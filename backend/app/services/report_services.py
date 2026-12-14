import csv
import io
from typing import Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload
from app.api.schemas.reports import ReportsSummaryResponse, TopResourceUsage
from app.db.models import (
    Department,
    Reservation,
    Resource,
    Room,
    StareRezervare,
    StareTehnica,
    TechnicalHistory,
    User,
    UserRole,
)
from app.utils.access import is_structure_admin, is_student

_CSV_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: object) -> str:
    """Previne CSV Formula Injection în Excel/LibreOffice pentru celulele exportate."""
    text = "" if value is None else str(value)
    if text and text[0] in _CSV_FORMULA_PREFIXES:
        return f"'{text}"
    return text


class ReportService:
    def _actor_scope(self, actor: User) -> str:
        if is_structure_admin(actor):
            return "global"
        if actor.role_rel and actor.role_rel.nume == UserRole.RESPONSABIL_LABORATOR.value:
            return "lab"
        if actor.role_rel and actor.role_rel.nume == UserRole.PROFESOR.value:
            return "personal"
        return "student"

    def _apply_reservation_scope(self, stmt, actor: User):
        scope = self._actor_scope(actor)
        if scope == "global":
            return stmt
        if scope == "lab":
            return stmt.join(Resource, Reservation.resursa_id == Resource.id).join(
                Room, Resource.sala_id == Room.id
            ).where(Room.responsabil_id == actor.id_utilizator)
        return stmt.where(Reservation.utilizator_id == actor.id_utilizator)

    def _apply_resource_scope(self, stmt, actor: User):
        scope = self._actor_scope(actor)
        if scope == "global":
            return stmt
        if scope == "lab":
            return stmt.join(Room, Resource.sala_id == Room.id).where(
                Room.responsabil_id == actor.id_utilizator
            )
        if is_student(actor) and actor.facultate_id is not None:
            return stmt.join(Room, Resource.sala_id == Room.id).join(
                Department, Room.departament_id == Department.id
            ).where(Department.facultate_id == actor.facultate_id)
        return stmt

    async def get_summary(self, db: AsyncSession, actor: User) -> ReportsSummaryResponse:
        scope = self._actor_scope(actor)

        # 1. Rezervări pe stare
        resv_stmt = select(Reservation.stare, func.count(Reservation.id)).group_by(Reservation.stare)
        resv_stmt = self._apply_reservation_scope(resv_stmt, actor)
        resv_rows = (await db.execute(resv_stmt)).all()
        reservations_by_status = {status.value: 0 for status in StareRezervare}
        for st, cnt in resv_rows:
            key = st.value if isinstance(st, StareRezervare) else str(st)
            reservations_by_status[key] = int(cnt)
        total_reservations = sum(reservations_by_status.values())

        decided = (
            reservations_by_status[StareRezervare.APROBATA.value]
            + reservations_by_status[StareRezervare.FINALIZATA.value]
            + reservations_by_status[StareRezervare.RESPINSA.value]
        )
        approved_or_done = (
            reservations_by_status[StareRezervare.APROBATA.value]
            + reservations_by_status[StareRezervare.FINALIZATA.value]
        )
        approval_rate_pct = round((approved_or_done / decided) * 100.0, 1) if decided > 0 else 0.0

        # 2. Resurse active pe stare tehnică
        res_stmt = (
            select(Resource.stare_tehnica, func.count(Resource.id))
            .where(Resource.este_activ.is_(True))
            .group_by(Resource.stare_tehnica)
        )
        res_stmt = self._apply_resource_scope(res_stmt, actor)
        res_rows = (await db.execute(res_stmt)).all()
        resources_by_state = {st.value: 0 for st in StareTehnica}
        for st, cnt in res_rows:
            key = st.value if isinstance(st, StareTehnica) else str(st)
            resources_by_state[key] = int(cnt)
        total_resources = sum(resources_by_state.values())

        # 3. Jurnal tehnic
        if scope == "global":
            tech_stmt = select(func.count(TechnicalHistory.id))
            total_technical = int((await db.execute(tech_stmt)).scalar_one() or 0)
        elif scope == "lab":
            tech_stmt = (
                select(func.count(TechnicalHistory.id))
                .join(Resource, TechnicalHistory.resursa_id == Resource.id)
                .join(Room, Resource.sala_id == Room.id)
                .where(Room.responsabil_id == actor.id_utilizator)
            )
            total_technical = int((await db.execute(tech_stmt)).scalar_one() or 0)
        else:
            total_technical = 0

        # 4. Top 5 resurse rezervate
        top_stmt = (
            select(
                Resource.id,
                Resource.nume,
                Resource.cod_inventar,
                Room.cod,
                func.count(Reservation.id).label("cnt"),
            )
            .join(Reservation, Reservation.resursa_id == Resource.id)
            .join(Room, Resource.sala_id == Room.id)
            .group_by(Resource.id, Resource.nume, Resource.cod_inventar, Room.cod)
            .order_by(func.count(Reservation.id).desc(), Resource.id.asc())
            .limit(5)
        )
        if scope == "lab":
            top_stmt = top_stmt.where(Room.responsabil_id == actor.id_utilizator)
        elif scope in ("student", "personal"):
            top_stmt = top_stmt.where(Reservation.utilizator_id == actor.id_utilizator)
        top_rows = (await db.execute(top_stmt)).all()
        top_resources = [
            TopResourceUsage(
                resursa_id=row[0],
                nume=row[1],
                cod_inventar=row[2],
                sala_cod=row[3] or "—",
                total_rezervari=int(row[4]),
            )
            for row in top_rows
        ]

        return ReportsSummaryResponse(
            scope=scope,
            total_reservations=total_reservations,
            reservations_by_status=reservations_by_status,
            approval_rate_pct=approval_rate_pct,
            total_resources=total_resources,
            resources_by_state=resources_by_state,
            total_technical_entries=total_technical,
            top_resources=top_resources,
        )

    async def export_reservations_csv(
        self,
        db: AsyncSession,
        actor: User,
        stare: Optional[StareRezervare] = None,
    ) -> str:
        stmt = (
            select(Reservation)
            .options(
                joinedload(Reservation.resource).joinedload(Resource.room),
                joinedload(Reservation.user),
            )
            .order_by(Reservation.data_inceput.desc(), Reservation.id.desc())
        )
        stmt = self._apply_reservation_scope(stmt, actor)
        if stare is not None:
            stmt = stmt.where(Reservation.stare == stare)

        rows = (await db.execute(stmt)).unique().scalars().all()

        buf = io.StringIO()
        buf.write("\ufeff")  # UTF-8 BOM pentru compatibilitate directă cu Microsoft Excel (diacritice)
        writer = csv.writer(buf, delimiter=",")
        writer.writerow([
            "ID",
            "Resursă",
            "Cod inventar",
            "Sală",
            "Solicitant",
            "Email solicitant",
            "Data început",
            "Data sfârșit",
            "Stare",
            "Scop",
            "Motiv respingere",
        ])

        for r in rows:
            res = r.resource
            room = res.room if res else None
            usr = r.user
            st_val = r.stare.value if isinstance(r.stare, StareRezervare) else str(r.stare)
            writer.writerow([
                sanitize_csv_cell(r.id),
                sanitize_csv_cell(res.nume if res else ""),
                sanitize_csv_cell(res.cod_inventar if res else ""),
                sanitize_csv_cell(room.cod if room else ""),
                sanitize_csv_cell(usr.nume if usr else ""),
                sanitize_csv_cell(usr.email if usr else ""),
                sanitize_csv_cell(r.data_inceput.isoformat() if r.data_inceput else ""),
                sanitize_csv_cell(r.data_sfarsit.isoformat() if r.data_sfarsit else ""),
                sanitize_csv_cell(st_val),
                sanitize_csv_cell(r.scop or ""),
                sanitize_csv_cell(r.motiv_respingere or ""),
            ])

        return buf.getvalue()


report_service = ReportService()

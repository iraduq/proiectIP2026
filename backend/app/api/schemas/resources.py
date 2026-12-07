from datetime import datetime
from typing import Generic, Optional, TypeVar
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.db.models import StareRezervare, StareTehnica

ItemT = TypeVar("ItemT")


class PaginatedResponse(BaseModel, Generic[ItemT]):
    items: list[ItemT]
    total: int
    skip: int
    limit: int


_ALLOWED_IMAGE_PREFIXES = ("http://", "https://", "/")


def _clean_resource_text(value: Optional[str], *, field: str) -> Optional[str]:
    if value is None:
        return value
    value = value.strip()
    if field == "nume" and len(value) < 2:
        raise ValueError("Denumirea resursei trebuie să conțină cel puțin 2 caractere (fără spații).")
    return value


def _check_image_url(value: Optional[str]) -> Optional[str]:
    if value is None or not value.strip():
        return None
    value = value.strip()
    if not value.lower().startswith(_ALLOWED_IMAGE_PREFIXES) or value.startswith("//"):
        raise ValueError("URL-ul imaginii trebuie să înceapă cu http://, https:// sau /.")
    return value


# ===================== CATEGORIES =====================
class CategoryCreate(BaseModel):
    nume: str = Field(..., min_length=2, max_length=100)
    descriere: Optional[str] = Field(None, max_length=500)


class CategoryUpdate(BaseModel):
    nume: Optional[str] = Field(None, min_length=2, max_length=100)
    descriere: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nume: str
    descriere: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    resources_count: int = 0


# ===================== RESOURCES =====================
class ResourceCreate(BaseModel):
    nume: str = Field(..., min_length=2, max_length=255)
    cod_inventar: str = Field(..., min_length=2, max_length=50)
    categorie_id: int = Field(..., gt=0)
    sala_id: int = Field(..., gt=0)
    descriere: Optional[str] = Field(None, max_length=500)
    specificatii: Optional[str] = Field(None, max_length=1000)
    stare_tehnica: StareTehnica = StareTehnica.DISPONIBILA
    imagine_url: Optional[str] = Field(None, max_length=500)

    @field_validator("nume")
    @classmethod
    def _strip_nume(cls, v: Optional[str]) -> Optional[str]:
        return _clean_resource_text(v, field="nume")

    @field_validator("imagine_url")
    @classmethod
    def _validate_imagine(cls, v: Optional[str]) -> Optional[str]:
        return _check_image_url(v)


class ResourceUpdate(BaseModel):
    nume: Optional[str] = Field(None, min_length=2, max_length=255)
    cod_inventar: Optional[str] = Field(None, min_length=2, max_length=50)
    categorie_id: Optional[int] = Field(None, gt=0)
    sala_id: Optional[int] = Field(None, gt=0)
    descriere: Optional[str] = Field(None, max_length=500)
    specificatii: Optional[str] = Field(None, max_length=1000)
    stare_tehnica: Optional[StareTehnica] = None
    imagine_url: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None

    @field_validator("nume")
    @classmethod
    def _strip_nume(cls, v: Optional[str]) -> Optional[str]:
        return _clean_resource_text(v, field="nume")

    @field_validator("imagine_url")
    @classmethod
    def _validate_imagine(cls, v: Optional[str]) -> Optional[str]:
        return _check_image_url(v)


class ResourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nume: str
    cod_inventar: str
    categorie_id: int
    categorie_nume: Optional[str] = None
    sala_id: int
    sala_cod: Optional[str] = None
    sala_nume: Optional[str] = None
    departament_id: Optional[int] = None
    departament_nume: Optional[str] = None
    facultate_id: Optional[int] = None
    facultate_nume: Optional[str] = None
    institutie_id: Optional[int] = None
    institutie_nume: Optional[str] = None
    stare_tehnica: StareTehnica
    descriere: Optional[str] = None
    specificatii: Optional[str] = None
    imagine_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ===================== RESERVATIONS =====================
class ReservationCreate(BaseModel):
    resursa_id: int = Field(..., gt=0)
    data_inceput: datetime
    data_sfarsit: datetime
    scop: str = Field(..., min_length=3, max_length=500)


class ReservationStatusUpdate(BaseModel):
    stare: StareRezervare
    motiv_respingere: Optional[str] = Field(None, max_length=500)


class ReservationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    resursa_id: int
    resursa_nume: Optional[str] = None
    resursa_cod: Optional[str] = None
    categorie_id: Optional[int] = None
    categorie_nume: Optional[str] = None
    sala_id: Optional[int] = None
    sala_nume: Optional[str] = None
    facultate_id: Optional[int] = None
    facultate_nume: Optional[str] = None
    utilizator_id: int
    utilizator_nume: Optional[str] = None
    utilizator_email: Optional[str] = None
    utilizator_rol: Optional[str] = None
    numar_matricol: Optional[str] = None
    data_inceput: datetime
    data_sfarsit: datetime
    stare: StareRezervare
    scop: str
    motiv_respingere: Optional[str] = None
    preluat_la: Optional[datetime] = None
    stare_predare: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentQuotaResponse(BaseModel):
    active_count: int
    max_limit: int = 4
    can_reserve: bool
    active_reservations: list[ReservationResponse] = []


class HourlySlot(BaseModel):
    ora: str
    status: str
    rezervare_id: Optional[int] = None


class DayAvailability(BaseModel):
    data: str
    zi_nume: str
    slots: list[HourlySlot]


class ResourceAvailabilityResponse(BaseModel):
    resursa_id: int
    stare_tehnica: StareTehnica
    zile: list[DayAvailability]


class TechnicalHistoryCreate(BaseModel):
    resursa_id: int = Field(..., gt=0)
    tip_interventie: str = Field(..., min_length=2, max_length=100)
    descriere: str = Field(..., min_length=3, max_length=1000)
    stare_noua: StareTehnica


class TechnicalHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    resursa_id: int
    resursa_nume: Optional[str] = None
    resursa_cod: Optional[str] = None
    utilizator_id: int
    utilizator_nume: Optional[str] = None
    tip_interventie: str
    descriere: str
    stare_anterioara: StareTehnica
    stare_noua: StareTehnica
    created_at: datetime

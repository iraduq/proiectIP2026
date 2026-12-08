from pydantic import BaseModel, ConfigDict, Field


class TopResourceUsage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    resursa_id: int
    nume: str
    cod_inventar: str
    sala_cod: str
    total_rezervari: int


class ReportsSummaryResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scope: str
    total_reservations: int
    reservations_by_status: dict[str, int] = Field(default_factory=dict)
    approval_rate_pct: float
    total_resources: int
    resources_by_state: dict[str, int] = Field(default_factory=dict)
    total_technical_entries: int
    top_resources: list[TopResourceUsage] = Field(default_factory=list)

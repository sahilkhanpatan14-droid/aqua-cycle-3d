"""Pydantic schemas for validation and OpenAPI documentation."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

WATER_SOURCES = ("Bathroom", "Wash basin", "Laundry", "Kitchen")


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class SampleCreate(BaseModel):
    source: Literal["Bathroom", "Wash basin", "Laundry", "Kitchen"]
    volume_l: float = Field(gt=0, le=5000, description="Measured sample volume in litres")
    ph: float = Field(ge=0, le=14, description="Measured initial pH")
    tds_ppm: float = Field(ge=0, le=5000, description="Measured initial TDS in ppm")
    turbidity_ntu: float = Field(ge=0, le=4000, description="Measured initial turbidity in NTU")
    collected_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=1000)
    is_demo: bool = False


class SampleUpdate(BaseModel):
    source: Literal["Bathroom", "Wash basin", "Laundry", "Kitchen"] | None = None
    volume_l: float | None = Field(default=None, gt=0, le=5000)
    ph: float | None = Field(default=None, ge=0, le=14)
    tds_ppm: float | None = Field(default=None, ge=0, le=5000)
    turbidity_ntu: float | None = Field(default=None, ge=0, le=4000)
    collected_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=1000)


class ProgressUpdate(BaseModel):
    status: Literal["running", "paused", "completed"]
    current_stage: str | None = Field(default=None, max_length=40)
    progress: float | None = Field(default=None, ge=0, le=100)


class DecisionRequest(BaseModel):
    soil_moisture_pct: float = Field(ge=0, le=100)


class CriteriaUpdate(BaseModel):
    ph_min: float | None = Field(default=None, ge=0, le=14)
    ph_max: float | None = Field(default=None, ge=0, le=14)
    tds_preferred_max_ppm: float | None = Field(default=None, ge=50, le=5000)
    tds_hard_max_ppm: float | None = Field(default=None, ge=50, le=5000)
    turbidity_preferred_max_ntu: float | None = Field(default=None, ge=1, le=1000)
    turbidity_hard_max_ntu: float | None = Field(default=None, ge=1, le=4000)
    soil_moisture_postpone_pct: float | None = Field(default=None, ge=0, le=100)
    target_soil_moisture_pct: float | None = Field(default=None, ge=0, le=100)
    min_reuse_volume_l: float | None = Field(default=None, ge=0, le=1000)

    @field_validator("ph_max")
    @classmethod
    def validate_range(cls, value: float | None, info):
        minimum = info.data.get("ph_min")
        if value is not None and minimum is not None and value <= minimum:
            raise ValueError("ph_max must be greater than ph_min")
        return value


class IrrigationRequest(BaseModel):
    soil_moisture_pct: float = Field(ge=0, le=100)
    target_moisture_pct: float | None = Field(default=None, ge=0, le=100)
    area_m2: float = Field(default=12, gt=0, le=10000)
    root_depth_mm: float = Field(default=300, gt=0, le=3000)
    efficiency: float = Field(default=0.9, ge=0.3, le=1.0)
    apply: bool = True


class HealthResponse(BaseModel):
    status: str
    version: str
    mode: str
    database: str
    disclaimer: str


class MessageResponse(BaseModel):
    message: str

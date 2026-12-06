"""SQLAlchemy ORM models.

All records are owned by a user; every query in the API layer is scoped by
``user_id`` so one account can never read another account's samples.
"""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow() -> datetime:
    """Naive UTC timestamp (SQLite stores no timezone information)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(120), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    criteria_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    collections = relationship(
        "GreywaterCollection", back_populates="owner", cascade="all, delete-orphan"
    )
    sessions = relationship(
        "TreatmentSession", back_populates="owner", cascade="all, delete-orphan"
    )
    irrigation_records = relationship(
        "IrrigationRecord", back_populates="owner", cascade="all, delete-orphan"
    )
    analytics = relationship(
        "EnvironmentalAnalytics", back_populates="owner", cascade="all, delete-orphan"
    )


class GreywaterCollection(Base):
    """A physically collected greywater sample and its *measured* initial quality."""

    __tablename__ = "greywater_collections"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    sample_code = Column(String(32), nullable=False, index=True)
    source = Column(String(40), nullable=False)
    volume_l = Column(Float, nullable=False)
    ph = Column(Float, nullable=False)
    tds_ppm = Column(Float, nullable=False)
    turbidity_ntu = Column(Float, nullable=False)
    collected_at = Column(DateTime, nullable=False, default=utcnow)
    notes = Column(Text, nullable=True)
    is_demo = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    owner = relationship("User", back_populates="collections")
    readings = relationship(
        "WaterQualityReading", back_populates="collection", cascade="all, delete-orphan"
    )
    sessions = relationship(
        "TreatmentSession", back_populates="collection", cascade="all, delete-orphan"
    )


class WaterQualityReading(Base):
    """Stores measured and simulated readings separately (never overwritten)."""

    __tablename__ = "water_quality_readings"

    id = Column(Integer, primary_key=True)
    collection_id = Column(
        Integer, ForeignKey("greywater_collections.id", ondelete="CASCADE"), nullable=False, index=True
    )
    session_id = Column(Integer, ForeignKey("treatment_sessions.id", ondelete="CASCADE"), nullable=True)
    kind = Column(String(32), nullable=False)  # initial_measured | simulated_final | simulated_stage
    stage_key = Column(String(40), nullable=True)
    ph = Column(Float, nullable=False)
    tds_ppm = Column(Float, nullable=False)
    turbidity_ntu = Column(Float, nullable=False)
    volume_l = Column(Float, nullable=False)
    note = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    collection = relationship("GreywaterCollection", back_populates="readings")


class TreatmentSession(Base):
    __tablename__ = "treatment_sessions"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    collection_id = Column(
        Integer, ForeignKey("greywater_collections.id", ondelete="CASCADE"), nullable=False, index=True
    )
    session_code = Column(String(32), nullable=False, index=True)
    status = Column(String(20), default="completed", nullable=False)  # running | paused | completed
    current_stage = Column(String(40), nullable=True)
    progress = Column(Float, default=0.0, nullable=False)
    decision = Column(String(40), nullable=True)
    decision_json = Column(Text, nullable=True)
    soil_moisture_pct = Column(Float, nullable=True)
    final_ph = Column(Float, nullable=True)
    final_tds_ppm = Column(Float, nullable=True)
    final_turbidity_ntu = Column(Float, nullable=True)
    final_volume_l = Column(Float, nullable=True)
    log_reduction = Column(Float, nullable=True)
    turbidity_removal_pct = Column(Float, nullable=True)
    tds_removal_pct = Column(Float, nullable=True)
    assumptions_version = Column(String(20), nullable=True)
    started_at = Column(DateTime, default=utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)

    owner = relationship("User", back_populates="sessions")
    collection = relationship("GreywaterCollection", back_populates="sessions")
    stages = relationship(
        "TreatmentStage",
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="TreatmentStage.stage_order",
    )
    irrigation_records = relationship(
        "IrrigationRecord", back_populates="session", cascade="all, delete-orphan"
    )


class TreatmentStage(Base):
    __tablename__ = "treatment_stages"

    id = Column(Integer, primary_key=True)
    session_id = Column(
        Integer, ForeignKey("treatment_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    stage_key = Column(String(40), nullable=False)
    name = Column(String(80), nullable=False)
    stage_order = Column(Integer, nullable=False)
    ph = Column(Float, nullable=False)
    tds_ppm = Column(Float, nullable=False)
    turbidity_ntu = Column(Float, nullable=False)
    volume_l = Column(Float, nullable=False)
    turbidity_removal_pct = Column(Float, nullable=False, default=0.0)
    tds_removal_pct = Column(Float, nullable=False, default=0.0)
    log_reduction = Column(Float, nullable=True)
    detail = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    session = relationship("TreatmentSession", back_populates="stages")


class IrrigationRecord(Base):
    __tablename__ = "irrigation_records"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    session_id = Column(
        Integer, ForeignKey("treatment_sessions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    soil_moisture_pct = Column(Float, nullable=False)
    target_moisture_pct = Column(Float, nullable=False)
    area_m2 = Column(Float, nullable=False)
    root_depth_mm = Column(Float, nullable=False)
    efficiency = Column(Float, nullable=False)
    requirement_l = Column(Float, nullable=False)
    available_l = Column(Float, nullable=False)
    applied_l = Column(Float, nullable=False, default=0.0)
    status = Column(String(30), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    owner = relationship("User", back_populates="irrigation_records")
    session = relationship("TreatmentSession", back_populates="irrigation_records")


class EnvironmentalAnalytics(Base):
    __tablename__ = "environmental_analytics"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(Date, nullable=False)
    water_collected_l = Column(Float, default=0.0, nullable=False)
    water_processed_l = Column(Float, default=0.0, nullable=False)
    water_reused_l = Column(Float, default=0.0, nullable=False)
    water_diverted_l = Column(Float, default=0.0, nullable=False)
    freshwater_saved_l = Column(Float, default=0.0, nullable=False)
    sessions_completed = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    owner = relationship("User", back_populates="analytics")

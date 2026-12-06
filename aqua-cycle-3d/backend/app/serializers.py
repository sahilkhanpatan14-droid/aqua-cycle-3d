"""Conversion helpers between ORM objects and API responses."""

import json
from datetime import datetime
from typing import Any

from .models import GreywaterCollection, IrrigationRecord, TreatmentSession


def iso(value: datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.isoformat() + "Z"
    return value.isoformat()


def sample_summary(sample: GreywaterCollection, session_count: int = 0, latest_session_id: int | None = None) -> dict[str, Any]:
    return {
        "id": sample.id,
        "sample_code": sample.sample_code,
        "source": sample.source,
        "volume_l": sample.volume_l,
        "ph": sample.ph,
        "tds_ppm": sample.tds_ppm,
        "turbidity_ntu": sample.turbidity_ntu,
        "collected_at": iso(sample.collected_at),
        "notes": sample.notes,
        "is_demo": sample.is_demo,
        "created_at": iso(sample.created_at),
        "session_count": session_count,
        "latest_session_id": latest_session_id,
    }


def initial_reading(sample: GreywaterCollection) -> dict[str, Any]:
    return {
        "ph": sample.ph,
        "tds_ppm": sample.tds_ppm,
        "turbidity_ntu": sample.turbidity_ntu,
        "volume_l": sample.volume_l,
        "label": "Measured initial sample",
        "is_measured": True,
    }


def final_reading(session: TreatmentSession) -> dict[str, Any]:
    return {
        "ph": session.final_ph,
        "tds_ppm": session.final_tds_ppm,
        "turbidity_ntu": session.final_turbidity_ntu,
        "volume_l": session.final_volume_l,
        "label": "Simulated post-treatment result",
        "is_measured": False,
    }


def decision_detail(session: TreatmentSession) -> dict[str, Any] | None:
    if not session.decision_json:
        return None
    try:
        return json.loads(session.decision_json)
    except json.JSONDecodeError:
        return None


def stage_summary(stage) -> dict[str, Any]:
    return {
        "id": stage.id,
        "key": stage.stage_key,
        "name": stage.name,
        "order": stage.stage_order,
        "ph": stage.ph,
        "tds_ppm": stage.tds_ppm,
        "turbidity_ntu": stage.turbidity_ntu,
        "volume_l": stage.volume_l,
        "turbidity_removal_pct": stage.turbidity_removal_pct,
        "tds_removal_pct": stage.tds_removal_pct,
        "log_reduction": stage.log_reduction,
        "detail": stage.detail,
    }


def irrigation_record(record: IrrigationRecord) -> dict[str, Any]:
    return {
        "id": record.id,
        "session_id": record.session_id,
        "soil_moisture_pct": record.soil_moisture_pct,
        "target_moisture_pct": record.target_moisture_pct,
        "area_m2": record.area_m2,
        "root_depth_mm": record.root_depth_mm,
        "efficiency": record.efficiency,
        "requirement_l": record.requirement_l,
        "available_l": record.available_l,
        "applied_l": record.applied_l,
        "status": record.status,
        "created_at": iso(record.created_at),
    }


def session_summary(session: TreatmentSession) -> dict[str, Any]:
    detail = decision_detail(session) or {}
    return {
        "id": session.id,
        "session_code": session.session_code,
        "collection_id": session.collection_id,
        "sample_code": session.collection.sample_code if session.collection else None,
        "source": session.collection.source if session.collection else None,
        "sample_volume_l": session.collection.volume_l if session.collection else None,
        "is_demo": session.collection.is_demo if session.collection else False,
        "status": session.status,
        "current_stage": session.current_stage,
        "progress": session.progress,
        "started_at": iso(session.started_at),
        "completed_at": iso(session.completed_at),
        "initial": initial_reading(session.collection) if session.collection else None,
        "final": final_reading(session),
        "decision": session.decision,
        "decision_label": detail.get("label"),
        "water_reused_l": (session.final_volume_l or 0) if session.decision == "permitted" else 0,
        "water_diverted_l": (session.final_volume_l or 0) if session.decision == "diversion" else 0,
        "turbidity_removal_pct": session.turbidity_removal_pct,
        "tds_removal_pct": session.tds_removal_pct,
        "log_reduction": session.log_reduction,
        "assumptions_version": session.assumptions_version,
    }


def session_detail(session: TreatmentSession) -> dict[str, Any]:
    data = session_summary(session)
    data.update(
        {
            "stages": [stage_summary(stage) for stage in session.stages],
            "decision_detail": decision_detail(session),
            "irrigation_records": [irrigation_record(r) for r in session.irrigation_records],
            "soil_moisture_pct": session.soil_moisture_pct,
            "assumptions_version": session.assumptions_version,
            "disclaimer": (
                "Initial values are the user's measured inputs. All post-treatment values are "
                "model outputs produced by configurable treatment assumptions, not laboratory results."
            ),
        }
    )
    return data

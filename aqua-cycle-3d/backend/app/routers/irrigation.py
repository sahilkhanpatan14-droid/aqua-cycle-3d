"""Soil moisture / drip irrigation simulation and record keeping."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import IrrigationRecord, TreatmentSession, User
from ..schemas import IrrigationRequest, MessageResponse
from ..serializers import irrigation_record, session_detail
from ..services.analytics import rebuild_analytics
from ..simulation import compute_irrigation, load_assumptions

router = APIRouter(prefix="/irrigation", tags=["Irrigation Simulation"])


class IrrigationSimulationRequest(IrrigationRequest):
    session_id: int


@router.get("/defaults")
def defaults(current_user: User = Depends(get_current_user)) -> dict:
    config = load_assumptions()["irrigation"]
    return {
        **config,
        "field_capacity_pct": config["field_capacity_pct"],
        "wilting_point_pct": config["wilting_point_pct"],
        "note": "Defaults are simulation parameters for a demonstration garden, not site measurements.",
    }


@router.post("/simulate")
def simulate_irrigation(
    payload: IrrigationSimulationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    session = (
        db.query(TreatmentSession)
        .filter(
            TreatmentSession.id == payload.session_id,
            TreatmentSession.user_id == current_user.id,
        )
        .first()
    )
    if session is None:
        raise HTTPException(status_code=404, detail="Treatment session not found.")
    if session.final_volume_l is None:
        raise HTTPException(status_code=400, detail="This session has no simulated treated volume.")

    config = load_assumptions()["irrigation"]
    target = payload.target_moisture_pct or config["default_soil_moisture_pct"] + 30
    result = compute_irrigation(
        soil_moisture_pct=payload.soil_moisture_pct,
        target_moisture_pct=target,
        area_m2=payload.area_m2,
        root_depth_mm=payload.root_depth_mm,
        available_l=session.final_volume_l,
        efficiency=payload.efficiency,
        decision=session.decision or "further_treatment",
    )

    if not payload.apply:
        return {"calculation": result, "record": None, "session": session_detail(session)}

    existing = (
        db.query(IrrigationRecord)
        .filter(IrrigationRecord.session_id == session.id, IrrigationRecord.applied_l > 0)
        .first()
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "An irrigation event is already recorded for this session. "
                "Reset the irrigation record before applying again."
            ),
        )

    if result["applied_l"] <= 0:
        return {
            "calculation": result,
            "record": None,
            "session": session_detail(session),
            "message": result["message"],
        }

    record = IrrigationRecord(
        user_id=current_user.id,
        session_id=session.id,
        soil_moisture_pct=payload.soil_moisture_pct,
        target_moisture_pct=target,
        area_m2=payload.area_m2,
        root_depth_mm=payload.root_depth_mm,
        efficiency=payload.efficiency,
        requirement_l=result["requirement_l"],
        available_l=result["available_l"],
        applied_l=result["applied_l"],
        status=result["status"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    rebuild_analytics(db, current_user.id)
    return {
        "calculation": result,
        "record": irrigation_record(record),
        "session": session_detail(session),
    }


@router.get("/records")
def list_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 50,
) -> list[dict]:
    records = (
        db.query(IrrigationRecord)
        .filter(IrrigationRecord.user_id == current_user.id)
        .order_by(IrrigationRecord.created_at.desc())
        .limit(max(1, min(limit, 200)))
        .all()
    )
    return [
        {
            **irrigation_record(record),
            "session_code": record.session.session_code if record.session else None,
            "sample_code": (
                record.session.collection.sample_code
                if record.session and record.session.collection
                else None
            ),
        }
        for record in records
    ]


@router.delete("/session/{session_id}", response_model=MessageResponse)
def reset_irrigation(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageResponse:
    session = (
        db.query(TreatmentSession)
        .filter(
            TreatmentSession.id == session_id,
            TreatmentSession.user_id == current_user.id,
        )
        .first()
    )
    if session is None:
        raise HTTPException(status_code=404, detail="Treatment session not found.")
    db.query(IrrigationRecord).filter(IrrigationRecord.session_id == session.id).delete()
    db.commit()
    rebuild_analytics(db, current_user.id)
    return MessageResponse(message="Irrigation record reset for this session.")

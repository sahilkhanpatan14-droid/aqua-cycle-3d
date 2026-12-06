"""Treatment simulation sessions, playback state, decisions and reports."""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import GreywaterCollection, TreatmentSession, TreatmentStage, User, WaterQualityReading
from ..schemas import DecisionRequest, MessageResponse, ProgressUpdate
from ..serializers import session_detail, session_summary
from ..services.analytics import rebuild_analytics
from ..services.reports import build_session_report
from ..simulation import evaluate_water, load_assumptions, run_treatment
from ..utils import user_criteria

router = APIRouter(prefix="/simulations", tags=["Treatment Simulation"])


def _owned_session(db: Session, user: User, session_id: int) -> TreatmentSession:
    session = (
        db.query(TreatmentSession)
        .filter(TreatmentSession.id == session_id, TreatmentSession.user_id == user.id)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=404, detail="Treatment session not found.")
    return session


@router.get("")
def list_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = Query(default=50, ge=1, le=200),
    decision: str | None = Query(default=None),
    source: str | None = Query(default=None),
) -> list[dict]:
    query = db.query(TreatmentSession).filter(TreatmentSession.user_id == current_user.id)
    if decision:
        query = query.filter(TreatmentSession.decision == decision)
    if source:
        query = query.join(GreywaterCollection).filter(GreywaterCollection.source == source)
    sessions = query.order_by(TreatmentSession.started_at.desc()).limit(limit).all()
    return [session_summary(session) for session in sessions]


@router.post("", status_code=status.HTTP_201_CREATED)
def start_simulation(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    sample_id = payload.get("sample_id")
    if not isinstance(sample_id, int):
        raise HTTPException(status_code=422, detail="sample_id is required.")

    sample = (
        db.query(GreywaterCollection)
        .filter(
            GreywaterCollection.id == sample_id,
            GreywaterCollection.user_id == current_user.id,
        )
        .first()
    )
    if sample is None:
        raise HTTPException(status_code=404, detail="Sample not found.")

    assumptions = load_assumptions()
    simulation = run_treatment(
        initial={
            "ph": sample.ph,
            "tds": sample.tds_ppm,
            "turbidity": sample.turbidity_ntu,
            "volume": sample.volume_l,
        },
        source=sample.source,
        assumptions=assumptions,
    )

    session = TreatmentSession(
        user_id=current_user.id,
        collection_id=sample.id,
        session_code="pending",
        status="completed",
        current_stage="storage",
        progress=100.0,
        final_ph=simulation["final"]["ph"],
        final_tds_ppm=simulation["final"]["tds_ppm"],
        final_turbidity_ntu=simulation["final"]["turbidity_ntu"],
        final_volume_l=simulation["final"]["volume_l"],
        log_reduction=simulation["summary"]["log_reduction"],
        turbidity_removal_pct=simulation["summary"]["turbidity_removal_pct"],
        tds_removal_pct=simulation["summary"]["tds_removal_pct"],
        assumptions_version=simulation["assumptions_version"],
        started_at=datetime.now(timezone.utc).replace(tzinfo=None),
        completed_at=datetime.now(timezone.utc).replace(tzinfo=None),
    )
    db.add(session)
    db.flush()
    session.session_code = f"TS-{datetime.now(timezone.utc).year}-{session.id:04d}"

    for stage in simulation["stages"]:
        db.add(
            TreatmentStage(
                session_id=session.id,
                stage_key=stage["key"],
                name=stage["name"],
                stage_order=stage["order"],
                ph=stage["after"]["ph"],
                tds_ppm=stage["after"]["tds_ppm"],
                turbidity_ntu=stage["after"]["turbidity_ntu"],
                volume_l=stage["after"]["volume_l"],
                turbidity_removal_pct=stage["removal"]["turbidity_pct"],
                tds_removal_pct=stage["removal"]["tds_pct"],
                log_reduction=stage["log_reduction"],
                detail=stage["detail"],
            )
        )

    db.add(
        WaterQualityReading(
            collection_id=sample.id,
            session_id=session.id,
            kind="simulated_final",
            stage_key="storage",
            ph=simulation["final"]["ph"],
            tds_ppm=simulation["final"]["tds_ppm"],
            turbidity_ntu=simulation["final"]["turbidity_ntu"],
            volume_l=simulation["final"]["volume_l"],
            note="Simulated post-treatment output from the treatment model.",
        )
    )

    soil_moisture = float(assumptions["irrigation"]["default_soil_moisture_pct"])
    decision = evaluate_water(
        ph=simulation["final"]["ph"],
        tds_ppm=simulation["final"]["tds_ppm"],
        turbidity_ntu=simulation["final"]["turbidity_ntu"],
        volume_l=simulation["final"]["volume_l"],
        treatment_complete=True,
        soil_moisture_pct=soil_moisture,
        criteria=user_criteria(current_user),
    )
    session.decision = decision["decision"]
    session.decision_json = json.dumps(decision)
    session.soil_moisture_pct = soil_moisture

    db.commit()
    db.refresh(session)
    rebuild_analytics(db, current_user.id)
    return session_detail(session)


@router.get("/{session_id}")
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    session = _owned_session(db, current_user, session_id)
    return session_detail(session)


@router.patch("/{session_id}/progress")
def update_progress(
    session_id: int,
    payload: ProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    session = _owned_session(db, current_user, session_id)
    session.status = payload.status
    if payload.current_stage:
        session.current_stage = payload.current_stage
    if payload.progress is not None:
        session.progress = payload.progress
    if payload.status == "completed" and session.completed_at is None:
        session.completed_at = datetime.now(timezone.utc).replace(tzinfo=None)
    db.commit()
    db.refresh(session)
    return session_summary(session)


@router.post("/{session_id}/decision")
def evaluate_session(
    session_id: int,
    payload: DecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    session = _owned_session(db, current_user, session_id)
    sample = session.collection
    if sample is None or session.final_ph is None:
        raise HTTPException(status_code=400, detail="Session has no simulated final quality.")

    decision = evaluate_water(
        ph=session.final_ph,
        tds_ppm=session.final_tds_ppm or 0,
        turbidity_ntu=session.final_turbidity_ntu or 0,
        volume_l=session.final_volume_l or 0,
        treatment_complete=len(session.stages) == len(load_assumptions()["stages"]),
        soil_moisture_pct=payload.soil_moisture_pct,
        criteria=user_criteria(current_user),
    )
    session.decision = decision["decision"]
    session.decision_json = json.dumps(decision)
    session.soil_moisture_pct = payload.soil_moisture_pct
    db.commit()
    rebuild_analytics(db, current_user.id)
    return decision


@router.get("/{session_id}/report")
def download_report(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    session = _owned_session(db, current_user, session_id)
    pdf = build_session_report(session)
    filename = f"aqua-cycle-3d-{session.session_code}.pdf"
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/{session_id}", response_model=MessageResponse)
def delete_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageResponse:
    session = _owned_session(db, current_user, session_id)
    db.delete(session)
    db.commit()
    rebuild_analytics(db, current_user.id)
    return MessageResponse(message="Treatment session deleted.")

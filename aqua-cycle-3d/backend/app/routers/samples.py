"""Greywater sample collection, editing, comparison and demo generation."""

from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import GreywaterCollection, TreatmentSession, User, WaterQualityReading
from ..schemas import MessageResponse, SampleCreate, SampleUpdate
from ..serializers import sample_summary
from ..simulation.demo import generate_demo_sample
from ..utils import naive_utc

router = APIRouter(prefix="/samples", tags=["Greywater Samples"])


def _owned_sample(db: Session, user: User, sample_id: int) -> GreywaterCollection:
    sample = (
        db.query(GreywaterCollection)
        .filter(GreywaterCollection.id == sample_id, GreywaterCollection.user_id == user.id)
        .first()
    )
    if sample is None:
        raise HTTPException(status_code=404, detail="Sample not found.")
    return sample


def _next_sample_code(db: Session, user: User) -> str:
    count = db.query(GreywaterCollection).filter(GreywaterCollection.user_id == user.id).count()
    year = datetime.now(timezone.utc).year
    while True:
        count += 1
        code = f"GW-{year}-{count:04d}"
        exists = (
            db.query(GreywaterCollection)
            .filter(GreywaterCollection.user_id == user.id, GreywaterCollection.sample_code == code)
            .first()
        )
        if not exists:
            return code


def _create_sample(db: Session, user: User, payload: SampleCreate) -> GreywaterCollection:
    sample = GreywaterCollection(
        user_id=user.id,
        sample_code=_next_sample_code(db, user),
        source=payload.source,
        volume_l=payload.volume_l,
        ph=payload.ph,
        tds_ppm=payload.tds_ppm,
        turbidity_ntu=payload.turbidity_ntu,
        collected_at=naive_utc(payload.collected_at),
        notes=payload.notes,
        is_demo=payload.is_demo,
    )
    db.add(sample)
    db.flush()
    db.add(
        WaterQualityReading(
            collection_id=sample.id,
            kind="initial_measured",
            ph=sample.ph,
            tds_ppm=sample.tds_ppm,
            turbidity_ntu=sample.turbidity_ntu,
            volume_l=sample.volume_l,
            note="Initial values entered by the user from physical measurement.",
        )
    )
    db.commit()
    db.refresh(sample)
    return sample


@router.get("")
def list_samples(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    source: Literal["Bathroom", "Wash basin", "Laundry", "Kitchen"] | None = Query(default=None),
    include_demo: bool = Query(default=True),
    search: str | None = Query(default=None, max_length=60),
) -> list[dict]:
    query = db.query(GreywaterCollection).filter(GreywaterCollection.user_id == current_user.id)
    if source:
        query = query.filter(GreywaterCollection.source == source)
    if not include_demo:
        query = query.filter(GreywaterCollection.is_demo.is_(False))
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            GreywaterCollection.sample_code.ilike(pattern)
            | GreywaterCollection.source.ilike(pattern)
            | GreywaterCollection.notes.ilike(pattern)
        )
    samples = query.order_by(GreywaterCollection.collected_at.desc()).all()

    result = []
    for sample in samples:
        sessions = (
            db.query(TreatmentSession)
            .filter(TreatmentSession.collection_id == sample.id)
            .order_by(TreatmentSession.started_at.desc())
            .all()
        )
        result.append(
            sample_summary(
                sample,
                session_count=len(sessions),
                latest_session_id=sessions[0].id if sessions else None,
            )
        )
    return result


@router.get("/compare")
def compare_samples(
    ids: str = Query(description="Comma separated sample ids (2-4 samples)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    try:
        sample_ids = [int(value) for value in ids.split(",") if value.strip()]
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Sample ids must be integers.") from exc
    if len(sample_ids) < 2 or len(sample_ids) > 4:
        raise HTTPException(status_code=422, detail="Select between 2 and 4 samples to compare.")

    samples = [
        _owned_sample(db, current_user, sample_id)
        for sample_id in sample_ids
    ]
    rows = []
    for index, sample in enumerate(samples):
        base = samples[0]
        rows.append(
            {
                **sample_summary(sample),
                "delta_vs_first": {
                    "ph": round(sample.ph - base.ph, 2),
                    "tds_ppm": round(sample.tds_ppm - base.tds_ppm, 1),
                    "turbidity_ntu": round(sample.turbidity_ntu - base.turbidity_ntu, 2),
                    "volume_l": round(sample.volume_l - base.volume_l, 1),
                },
                "is_baseline": index == 0,
            }
        )
    return {"samples": rows}


@router.post("/demo", status_code=status.HTTP_201_CREATED)
def create_demo_sample(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    source: Literal["Bathroom", "Wash basin", "Laundry", "Kitchen"] | None = Query(default=None),
) -> dict:
    generated = generate_demo_sample()
    if source:
        generated["source"] = source
    payload = SampleCreate(**generated)
    sample = _create_sample(db, current_user, payload)
    return sample_summary(sample)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_sample(
    payload: SampleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    sample = _create_sample(db, current_user, payload)
    return sample_summary(sample)


@router.get("/{sample_id}")
def get_sample(
    sample_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    sample = _owned_sample(db, current_user, sample_id)
    sessions = (
        db.query(TreatmentSession)
        .filter(TreatmentSession.collection_id == sample.id)
        .order_by(TreatmentSession.started_at.desc())
        .all()
    )
    readings = (
        db.query(WaterQualityReading)
        .filter(WaterQualityReading.collection_id == sample.id)
        .order_by(WaterQualityReading.created_at.desc())
        .all()
    )
    return {
        **sample_summary(sample, len(sessions), sessions[0].id if sessions else None),
        "sessions": [
            {
                "id": session.id,
                "session_code": session.session_code,
                "started_at": session.started_at.isoformat() + "Z",
                "decision": session.decision,
                "final_ph": session.final_ph,
                "final_tds_ppm": session.final_tds_ppm,
                "final_turbidity_ntu": session.final_turbidity_ntu,
                "final_volume_l": session.final_volume_l,
            }
            for session in sessions
        ],
        "reading_history": [
            {
                "id": reading.id,
                "kind": reading.kind,
                "ph": reading.ph,
                "tds_ppm": reading.tds_ppm,
                "turbidity_ntu": reading.turbidity_ntu,
                "volume_l": reading.volume_l,
                "note": reading.note,
                "created_at": reading.created_at.isoformat() + "Z",
            }
            for reading in readings
        ],
    }


@router.patch("/{sample_id}")
def update_sample(
    sample_id: int,
    payload: SampleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    sample = _owned_sample(db, current_user, sample_id)
    updates = payload.model_dump(exclude_unset=True)

    quality_fields = {"ph", "tds_ppm", "turbidity_ntu", "volume_l"}
    changed_quality = False
    for field, value in updates.items():
        if field == "collected_at":
            setattr(sample, field, naive_utc(value))
        elif field == "notes":
            sample.notes = value
        elif value is not None:
            setattr(sample, field, value)
            if field in quality_fields:
                changed_quality = True

    if changed_quality:
        db.add(
            WaterQualityReading(
                collection_id=sample.id,
                kind="initial_measured",
                ph=sample.ph,
                tds_ppm=sample.tds_ppm,
                turbidity_ntu=sample.turbidity_ntu,
                volume_l=sample.volume_l,
                note="Initial measured values edited; previous entry retained in history.",
            )
        )
    db.commit()
    db.refresh(sample)
    return sample_summary(sample)


@router.delete("/{sample_id}", response_model=MessageResponse)
def delete_sample(
    sample_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageResponse:
    sample = _owned_sample(db, current_user, sample_id)
    db.delete(sample)
    db.commit()
    return MessageResponse(message="Sample and its simulation history were deleted.")

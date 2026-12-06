"""Environmental impact analytics and trends."""

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import (
    EnvironmentalAnalytics,
    GreywaterCollection,
    IrrigationRecord,
    TreatmentSession,
    User,
)
from ..serializers import decision_detail, session_summary

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def _latest_sessions_by_sample(sessions: list[TreatmentSession]) -> list[TreatmentSession]:
    latest: dict[int, TreatmentSession] = {}
    for session in sorted(sessions, key=lambda item: item.started_at):
        latest[session.collection_id] = session
    return list(latest.values())


@router.get("/summary")
def summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    samples = (
        db.query(GreywaterCollection)
        .filter(GreywaterCollection.user_id == current_user.id)
        .all()
    )
    sessions = (
        db.query(TreatmentSession)
        .filter(TreatmentSession.user_id == current_user.id)
        .order_by(TreatmentSession.started_at.desc())
        .all()
    )
    latest = _latest_sessions_by_sample(sessions)
    latest_by_id = {session.collection_id: session for session in latest}

    total_collected = sum(sample.volume_l for sample in samples)
    processed_samples = [sample for sample in samples if sample.id in latest_by_id]
    total_processed = sum(sample.volume_l for sample in processed_samples)
    approved = sum(
        (session.final_volume_l or 0)
        for session in latest
        if session.decision == "permitted"
    )
    diverted = sum(
        (session.final_volume_l or 0)
        for session in latest
        if session.decision == "diversion"
    )
    awaiting = sum(
        (session.final_volume_l or 0)
        for session in latest
        if session.decision in {"further_treatment", "postponed", None}
    )

    records = (
        db.query(IrrigationRecord)
        .filter(IrrigationRecord.user_id == current_user.id)
        .all()
    )
    applied = sum(record.applied_l for record in records)

    turbidity_removals = [
        session.turbidity_removal_pct
        for session in latest
        if session.turbidity_removal_pct is not None
    ]
    tds_removals = [session.tds_removal_pct for session in latest if session.tds_removal_pct is not None]

    source_totals: dict[str, dict[str, float]] = defaultdict(lambda: {"samples": 0, "volume_l": 0.0})
    for sample in samples:
        source_totals[sample.source]["samples"] += 1
        source_totals[sample.source]["volume_l"] += sample.volume_l

    recent = session_summary(sessions[0]) if sessions else None
    latest_detail = decision_detail(sessions[0]) if sessions else None

    return {
        "totals": {
            "samples_collected": len(samples),
            "sessions_run": len(sessions),
            "water_collected_l": round(total_collected, 2),
            "water_processed_l": round(total_processed, 2),
            "approved_reuse_l": round(approved, 2),
            "diverted_l": round(diverted, 2),
            "awaiting_treatment_l": round(awaiting, 2),
            "freshwater_saved_l": round(applied, 2),
            "reuse_rate_pct": round((approved / total_processed) * 100, 1) if total_processed else 0.0,
            "average_turbidity_removal_pct": (
                round(sum(turbidity_removals) / len(turbidity_removals), 1) if turbidity_removals else 0.0
            ),
            "average_tds_removal_pct": (
                round(sum(tds_removals) / len(tds_removals), 1) if tds_removals else 0.0
            ),
            "irrigation_events": len([record for record in records if record.applied_l > 0]),
        },
        "by_source": [
            {"source": source, "samples": int(values["samples"]), "volume_l": round(values["volume_l"], 2)}
            for source, values in sorted(source_totals.items())
        ],
        "latest_session": recent,
        "latest_decision": latest_detail,
        "disclaimer": (
            "All figures are derived from simulated treatment of user-entered samples. "
            "They are not metered or laboratory-verified environmental savings."
        ),
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/trends")
def trends(
    days: int = Query(default=30, ge=7, le=180),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    end = datetime.now(timezone.utc).date()
    start = end - timedelta(days=days - 1)
    rows = (
        db.query(EnvironmentalAnalytics)
        .filter(
            EnvironmentalAnalytics.user_id == current_user.id,
            EnvironmentalAnalytics.date >= start,
        )
        .all()
    )
    by_date = {row.date: row for row in rows}
    series = []
    for offset in range(days):
        day: date = start + timedelta(days=offset)
        row = by_date.get(day)
        series.append(
            {
                "date": day.isoformat(),
                "collected_l": round(row.water_collected_l, 2) if row else 0.0,
                "processed_l": round(row.water_processed_l, 2) if row else 0.0,
                "reused_l": round(row.water_reused_l, 2) if row else 0.0,
                "diverted_l": round(row.water_diverted_l, 2) if row else 0.0,
                "sessions": row.sessions_completed if row else 0,
            }
        )
    return series


@router.get("/monthly")
def monthly(
    months: int = Query(default=6, ge=3, le=24),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    rows = (
        db.query(EnvironmentalAnalytics)
        .filter(EnvironmentalAnalytics.user_id == current_user.id)
        .order_by(EnvironmentalAnalytics.date)
        .all()
    )
    buckets: dict[str, dict[str, float]] = defaultdict(
        lambda: {"collected": 0.0, "processed": 0.0, "reused": 0.0, "diverted": 0.0, "sessions": 0}
    )
    for row in rows:
        key = row.date.strftime("%Y-%m")
        buckets[key]["collected"] += row.water_collected_l
        buckets[key]["processed"] += row.water_processed_l
        buckets[key]["reused"] += row.water_reused_l
        buckets[key]["diverted"] += row.water_diverted_l
        buckets[key]["sessions"] += row.sessions_completed

    today = datetime.now(timezone.utc).date()
    keys = []
    year, month = today.year, today.month
    for _ in range(months):
        keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    keys.reverse()

    result = []
    for key in keys:
        values = buckets.get(key, {"collected": 0.0, "processed": 0.0, "reused": 0.0, "diverted": 0.0, "sessions": 0})
        result.append(
            {
                "month": key,
                "label": datetime.strptime(key + "-01", "%Y-%m-%d").strftime("%b %Y"),
                "collected_l": round(values["collected"], 2),
                "processed_l": round(values["processed"], 2),
                "reused_l": round(values["reused"], 2),
                "diverted_l": round(values["diverted"], 2),
                "sessions": int(values["sessions"]),
            }
        )
    return result

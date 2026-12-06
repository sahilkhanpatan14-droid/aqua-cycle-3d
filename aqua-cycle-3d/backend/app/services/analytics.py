"""Environmental analytics aggregation.

Rows are rebuilt from source records on every change so totals are idempotent
and can never double count. ``water_reused_l`` only counts water that was
actually applied in the irrigation simulator; approved-but-unapplied reuse is
reported separately by the summary endpoint.
"""

from collections import defaultdict
from datetime import date

from sqlalchemy.orm import Session

from ..models import (
    EnvironmentalAnalytics,
    GreywaterCollection,
    IrrigationRecord,
    TreatmentSession,
)


def rebuild_analytics(db: Session, user_id: int) -> None:
    db.query(EnvironmentalAnalytics).filter(EnvironmentalAnalytics.user_id == user_id).delete()

    buckets: dict[date, dict[str, float]] = defaultdict(
        lambda: {
            "collected": 0.0,
            "processed": 0.0,
            "reused": 0.0,
            "diverted": 0.0,
            "saved": 0.0,
            "sessions": 0,
        }
    )

    collections = db.query(GreywaterCollection).filter(GreywaterCollection.user_id == user_id).all()
    for sample in collections:
        buckets[sample.collected_at.date()]["collected"] += sample.volume_l

    sessions = db.query(TreatmentSession).filter(TreatmentSession.user_id == user_id).all()
    for session in sessions:
        day = session.started_at.date()
        buckets[day]["processed"] += session.collection.volume_l if session.collection else 0.0
        buckets[day]["sessions"] += 1
        if session.decision == "diversion":
            buckets[day]["diverted"] += session.final_volume_l or 0.0

    records = db.query(IrrigationRecord).filter(IrrigationRecord.user_id == user_id).all()
    for record in records:
        if record.applied_l > 0:
            day = record.created_at.date()
            buckets[day]["reused"] += record.applied_l
            buckets[day]["saved"] += record.applied_l

    for day, totals in sorted(buckets.items()):
        db.add(
            EnvironmentalAnalytics(
                user_id=user_id,
                date=day,
                water_collected_l=round(totals["collected"], 2),
                water_processed_l=round(totals["processed"], 2),
                water_reused_l=round(totals["reused"], 2),
                water_diverted_l=round(totals["diverted"], 2),
                freshwater_saved_l=round(totals["saved"], 2),
                sessions_completed=int(totals["sessions"]),
            )
        )
    db.commit()

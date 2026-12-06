"""Simulation assumptions and per-user irrigation suitability criteria."""

import json

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas import CriteriaUpdate, MessageResponse
from ..simulation import load_assumptions
from ..simulation.assumptions import default_criteria
from ..utils import user_criteria

router = APIRouter(prefix="/config", tags=["Configuration"])


@router.get("/public")
def public_config() -> dict:
    """Unauthenticated model metadata for the landing page."""
    assumptions = load_assumptions()
    return {
        "model_version": assumptions["version"],
        "stages": [
            {"key": stage["key"], "name": stage["name"], "order": stage["order"]}
            for stage in assumptions["stages"]
        ],
        "criteria_defaults": default_criteria(),
        "mode": "simulation-only",
        "disciplinary_note": assumptions["disciplinary_note"],
    }


@router.get("")
def get_config(current_user: User = Depends(get_current_user)) -> dict:
    assumptions = load_assumptions()
    overrides = {}
    if current_user.criteria_json:
        try:
            overrides = json.loads(current_user.criteria_json)
        except json.JSONDecodeError:
            overrides = {}
    return {
        "criteria": user_criteria(current_user),
        "criteria_defaults": default_criteria(),
        "criteria_overrides": overrides,
        "stages": assumptions["stages"],
        "uv": assumptions["uv"],
        "irrigation_defaults": assumptions["irrigation"],
        "model_version": assumptions["version"],
        "disciplinary_note": assumptions["disciplinary_note"],
    }


@router.put("/criteria")
def update_criteria(
    payload: CriteriaUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    effective = user_criteria(current_user)
    updates = payload.model_dump(exclude_unset=True, exclude_none=True)
    merged = {**effective, **updates}

    if merged["ph_min"] >= merged["ph_max"]:
        merged["ph_max"] = round(merged["ph_min"] + 0.1, 2)
    if merged["tds_hard_max_ppm"] < merged["tds_preferred_max_ppm"]:
        merged["tds_hard_max_ppm"] = merged["tds_preferred_max_ppm"]
    if merged["turbidity_hard_max_ntu"] < merged["turbidity_preferred_max_ntu"]:
        merged["turbidity_hard_max_ntu"] = merged["turbidity_preferred_max_ntu"]

    overrides = {key: merged[key] for key in default_criteria() if key != "reference_notes"}
    current_user.criteria_json = json.dumps(overrides)
    db.commit()
    db.refresh(current_user)

    return {
        "criteria": user_criteria(current_user),
        "criteria_defaults": default_criteria(),
        "message": "Criteria saved. Existing decisions are unchanged until re-evaluated.",
    }


@router.delete("/criteria", response_model=MessageResponse)
def reset_criteria(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageResponse:
    current_user.criteria_json = None
    db.commit()
    return MessageResponse(message="Criteria reset to project defaults.")

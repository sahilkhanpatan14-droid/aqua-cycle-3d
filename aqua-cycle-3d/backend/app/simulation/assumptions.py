"""Loading and merging simulation assumptions / decision criteria."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

CONFIG_PATH = Path(__file__).resolve().parent / "treatment_assumptions.json"


@lru_cache
def load_assumptions() -> dict[str, Any]:
    with CONFIG_PATH.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def default_criteria() -> dict[str, Any]:
    return dict(load_assumptions()["criteria"])


def resolve_criteria(overrides: dict[str, Any] | None) -> dict[str, Any]:
    """Merge user overrides onto the default criteria with hard validation."""
    criteria = default_criteria()
    if not overrides:
        return criteria

    for key, value in overrides.items():
        if key not in criteria or key == "reference_notes":
            continue
        if isinstance(criteria[key], (int, float)) and not isinstance(value, bool):
            criteria[key] = float(value)

    if criteria["ph_min"] >= criteria["ph_max"]:
        criteria["ph_min"], criteria["ph_max"] = 6.5, 8.4
    if criteria["tds_hard_max_ppm"] < criteria["tds_preferred_max_ppm"]:
        criteria["tds_hard_max_ppm"] = criteria["tds_preferred_max_ppm"]
    if criteria["turbidity_hard_max_ntu"] < criteria["turbidity_preferred_max_ntu"]:
        criteria["turbidity_hard_max_ntu"] = criteria["turbidity_preferred_max_ntu"]
    criteria["soil_moisture_postpone_pct"] = max(
        0.0, min(100.0, float(criteria["soil_moisture_postpone_pct"]))
    )
    criteria["target_soil_moisture_pct"] = max(
        criteria["soil_moisture_postpone_pct"],
        min(100.0, float(criteria["target_soil_moisture_pct"])),
    )
    return criteria

"""Irrigation requirement model for the simulated garden.

1 mm of water over 1 m² is 1 litre, so the gross requirement simplifies to:

    deficit_fraction = max(0, (target_pct - soil_pct) / 100)
    net_litres       = deficit_fraction * root_depth_mm * area_m2
    gross_litres     = net_litres / efficiency

The applied volume is limited by the treated water available.
"""

from typing import Any


def compute_irrigation(
    *,
    soil_moisture_pct: float,
    target_moisture_pct: float,
    area_m2: float,
    root_depth_mm: float,
    available_l: float,
    efficiency: float,
    decision: str,
) -> dict[str, Any]:
    soil = max(0.0, min(100.0, soil_moisture_pct))
    target = max(0.0, min(100.0, target_moisture_pct))
    efficiency = max(0.3, min(1.0, efficiency))
    deficit_fraction = max(0.0, (target - soil) / 100.0)
    net_litres = deficit_fraction * root_depth_mm * area_m2
    gross_litres = net_litres / efficiency
    applied = min(gross_litres, max(0.0, available_l))

    if decision not in {"permitted", "postponed"}:
        status = "blocked"
        message = "Irrigation is blocked by the water quality decision. Divert this batch instead."
        applied = 0.0
    elif gross_litres <= 0.001:
        status = "not_required"
        message = "Soil moisture is at or above the target; no irrigation is required."
        applied = 0.0
    elif decision == "postponed":
        status = "postponed"
        message = "Quality passes, but soil moisture is sufficient. Postpone and store the water."
        applied = 0.0
    elif applied < gross_litres - 0.01:
        status = "insufficient"
        message = (
            f"Available treated water ({available_l:.1f} L) covers only "
            f"{applied / gross_litres * 100:.0f}% of the calculated requirement."
        )
    else:
        status = "permitted"
        message = "The calculated irrigation requirement can be fully met from treated greywater."

    duration_minutes = applied / max(0.5, area_m2 * 0.35) if applied > 0 else 0.0

    return {
        "soil_moisture_pct": round(soil, 1),
        "target_moisture_pct": round(target, 1),
        "area_m2": round(area_m2, 2),
        "root_depth_mm": round(root_depth_mm, 0),
        "efficiency": round(efficiency, 2),
        "deficit_pct": round(deficit_fraction * 100, 1),
        "requirement_l": round(gross_litres, 2),
        "net_requirement_l": round(net_litres, 2),
        "available_l": round(available_l, 2),
        "applied_l": round(applied, 2),
        "coverage_pct": round((applied / gross_litres) * 100, 1) if gross_litres > 0 else 0.0,
        "estimated_duration_min": round(duration_minutes, 1),
        "status": status,
        "message": message,
    }

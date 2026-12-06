"""Deterministic greywater treatment simulation.

Model form (reproducible, no random noise):

* Turbidity:  T_out = max(floor, T_in * (1 - removal_stage))
  ``removal_stage`` may be per-source (screening) or a scalar fraction.
* TDS:        D_out = max(10, D_in * (1 - removal_stage))
* pH:         pH_out = pH_in + (7.2 - pH_in) * ph_pull
  A gentle, assumed buffering toward neutral; it is not a chemical model.
* Volume:     V_out = V_in * (1 - loss_stage)
* UV:         log10 reduction = min(max_log, dose_mj_cm2 / d90_mj_cm2)

Every stage records the arithmetic it applied. The measured initial values are
never mutated; the caller stores the output separately as simulated data.
"""

from typing import Any

from .assumptions import load_assumptions


def _resolve(value: Any, source: str) -> float:
    if isinstance(value, dict):
        return float(value.get(source, value.get("default", 0.0)))
    return float(value or 0.0)


def _round(value: float, digits: int = 2) -> float:
    return round(float(value), digits)


def run_treatment(
    initial: dict[str, float],
    source: str,
    assumptions: dict[str, Any] | None = None,
) -> dict[str, Any]:
    config = assumptions or load_assumptions()
    uv = config["uv"]
    stages_config = sorted(config["stages"], key=lambda stage: stage["order"])

    state = {
        "ph": float(initial["ph"]),
        "tds": float(initial["tds"]),
        "turbidity": float(initial["turbidity"]),
        "volume": float(initial["volume"]),
    }
    initial_snapshot = dict(state)
    results: list[dict[str, Any]] = []

    for stage in stages_config:
        before = dict(state)
        turbidity_removal = _resolve(stage.get("turbidity_removal", 0.0), source)
        tds_removal = _resolve(stage.get("tds_removal", 0.0), source)
        ph_pull = float(stage.get("ph_pull", 0.0))
        ph_target = float(stage.get("ph_target", 7.2))
        volume_loss = float(stage.get("volume_loss", 0.0))
        floor = float(stage.get("turbidity_floor_ntu", 0.0))

        log_reduction: float | None = None
        detail_parts: list[str] = []

        if stage.get("type") == "disinfection":
            dose = float(uv["dose_mj_cm2"])
            d90 = float(uv["d90_mj_cm2"])
            log_reduction = min(float(uv["max_log_reduction"]), dose / d90)
            detail_parts.append(
                f"UV dose {dose:g} mJ/cm² ÷ {d90:g} mJ/cm² per log = "
                f"{log_reduction:.2f} log₁₀ simulated microbial reduction (capped at "
                f"{uv['max_log_reduction']:g})."
            )

        new_turbidity = max(floor, before["turbidity"] * (1.0 - turbidity_removal))
        new_tds = max(10.0, before["tds"] * (1.0 - tds_removal))
        new_ph = before["ph"] + (ph_target - before["ph"]) * ph_pull
        new_volume = before["volume"] * (1.0 - volume_loss)

        if turbidity_removal > 0:
            detail_parts.append(
                f"Turbidity {before['turbidity']:.2f} × (1 − {turbidity_removal:.2f}) "
                f"= {new_turbidity:.2f} NTU"
            )
        if tds_removal > 0:
            detail_parts.append(
                f"TDS {before['tds']:.0f} × (1 − {tds_removal:.2f}) = {new_tds:.0f} ppm"
            )
        if ph_pull > 0:
            detail_parts.append(
                f"pH {before['ph']:.2f} + ({ph_target:g} − {before['ph']:.2f}) × "
                f"{ph_pull:.2f} = {new_ph:.2f}"
            )
        if volume_loss > 0:
            detail_parts.append(
                f"Volume {before['volume']:.2f} L × (1 − {volume_loss:.3f}) "
                f"= {new_volume:.2f} L"
            )
        if not detail_parts:
            detail_parts.append("No quality or volume change modelled at this stage.")

        state = {
            "ph": _round(new_ph),
            "tds": _round(new_tds, 1),
            "turbidity": _round(new_turbidity, 2),
            "volume": _round(new_volume, 2),
        }

        results.append(
            {
                "key": stage["key"],
                "name": stage["name"],
                "order": stage["order"],
                "type": stage.get("type", "process"),
                "description": stage["description"],
                "before": {
                    "ph": _round(before["ph"]),
                    "tds_ppm": _round(before["tds"], 1),
                    "turbidity_ntu": _round(before["turbidity"], 2),
                    "volume_l": _round(before["volume"], 2),
                },
                "after": {
                    "ph": state["ph"],
                    "tds_ppm": state["tds"],
                    "turbidity_ntu": state["turbidity"],
                    "volume_l": state["volume"],
                },
                "removal": {
                    "turbidity_pct": _round(
                        (1 - new_turbidity / before["turbidity"]) * 100 if before["turbidity"] else 0
                    ),
                    "tds_pct": _round(
                        (1 - new_tds / before["tds"]) * 100 if before["tds"] else 0
                    ),
                    "volume_loss_pct": _round(volume_loss * 100),
                },
                "log_reduction": log_reduction,
                "detail": " · ".join(detail_parts),
            }
        )

    final = {
        "ph": state["ph"],
        "tds_ppm": state["tds"],
        "turbidity_ntu": state["turbidity"],
        "volume_l": state["volume"],
    }
    turbidity_removal_pct = (
        (1 - state["turbidity"] / initial_snapshot["turbidity"]) * 100
        if initial_snapshot["turbidity"]
        else 0.0
    )
    tds_removal_pct = (
        (1 - state["tds"] / initial_snapshot["tds"]) * 100 if initial_snapshot["tds"] else 0.0
    )
    volume_retained_pct = (
        (state["volume"] / initial_snapshot["volume"]) * 100 if initial_snapshot["volume"] else 0.0
    )

    return {
        "stages": results,
        "initial": {
            "ph": _round(initial_snapshot["ph"]),
            "tds_ppm": _round(initial_snapshot["tds"], 1),
            "turbidity_ntu": _round(initial_snapshot["turbidity"], 2),
            "volume_l": _round(initial_snapshot["volume"], 2),
        },
        "final": final,
        "summary": {
            "turbidity_removal_pct": _round(turbidity_removal_pct),
            "tds_removal_pct": _round(tds_removal_pct),
            "volume_retained_pct": _round(volume_retained_pct),
            "volume_lost_l": _round(initial_snapshot["volume"] - state["volume"]),
            "log_reduction": min(float(uv["max_log_reduction"]), float(uv["dose_mj_cm2"]) / float(uv["d90_mj_cm2"])),
        },
        "assumptions_version": config["version"],
        "uv": uv,
    }

"""Rule-based irrigation suitability decision engine.

This is a *screening* engine over simulated pH, TDS and turbidity plus the
completion state of the treatment simulation. It cannot establish that water is
microbiologically safe; that requires laboratory analysis that this project
does not perform.
"""

from datetime import datetime, timezone
from typing import Any

DECISION_LABELS = {
    "permitted": "IRRIGATION PERMITTED UNDER CONFIGURED CRITERIA",
    "postponed": "IRRIGATION POSTPONED — SOIL MOISTURE SUFFICIENT",
    "further_treatment": "FURTHER TREATMENT RECOMMENDED",
    "diversion": "DIVERSION REQUIRED",
}

NEXT_ACTIONS = {
    "permitted": "Proceed to the irrigation simulator and apply only the calculated requirement.",
    "postponed": "Delay irrigation and re-check soil moisture; store treated water in a covered tank meanwhile.",
    "further_treatment": "Repeat or extend filtration/adsorption and re-run the simulation before reuse.",
    "diversion": "Divert this batch to sewer or a licensed disposal route; do not irrigate with it.",
}


def _status(value: float, low: float, high: float) -> str:
    if value < low:
        return "below"
    if value > high:
        return "above"
    return "within"


def evaluate_water(
    *,
    ph: float,
    tds_ppm: float,
    turbidity_ntu: float,
    volume_l: float,
    treatment_complete: bool,
    soil_moisture_pct: float,
    criteria: dict[str, Any],
) -> dict[str, Any]:
    passed: list[dict[str, Any]] = []
    failed: list[dict[str, Any]] = []
    warnings: list[str] = []

    def add_parameter(
        key: str,
        label: str,
        value: float,
        unit: str,
        low: float | None,
        high: float | None,
        hard_high: float | None = None,
    ) -> None:
        within = True
        if low is not None and value < low:
            within = False
        if high is not None and value > high:
            within = False
        entry = {
            "key": key,
            "label": label,
            "value": round(value, 2),
            "unit": unit,
            "criterion": (
                f"{low:g}–{high:g} {unit}" if low is not None else f"≤ {high:g} {unit}"
            ),
            "status": "passed" if within else ("failed_hard" if hard_high is not None and value > hard_high else "failed"),
        }
        (passed if within else failed).append(entry)

    add_parameter("ph", "pH", ph, "", criteria["ph_min"], criteria["ph_max"])
    add_parameter(
        "tds",
        "Total dissolved solids",
        tds_ppm,
        "ppm",
        None,
        criteria["tds_preferred_max_ppm"],
        criteria["tds_hard_max_ppm"],
    )
    add_parameter(
        "turbidity",
        "Turbidity",
        turbidity_ntu,
        "NTU",
        None,
        criteria["turbidity_preferred_max_ntu"],
        criteria["turbidity_hard_max_ntu"],
    )

    hard_failure = any(parameter["status"] == "failed_hard" for parameter in failed)
    soft_failure = any(parameter["status"] == "failed" for parameter in failed)
    sufficient_moisture = soil_moisture_pct >= criteria["soil_moisture_postpone_pct"]

    reasons: list[str] = []

    if not treatment_complete:
        decision = "further_treatment"
        reasons.append("The treatment simulation is not complete, so no final quality can be screened.")
        if failed:
            reasons.append(
                "Unresolved simulated parameters: "
                + ", ".join(parameter["label"] for parameter in failed)
                + "."
            )
    elif hard_failure:
        decision = "diversion"
        hard_names = [
            parameter["label"] for parameter in failed if parameter["status"] == "failed_hard"
        ]
        reasons.append(
            "At least one simulated parameter exceeds the hard diversion limit: "
            + ", ".join(hard_names)
            + "."
        )
        for parameter in failed:
            if parameter["status"] == "failed_hard":
                reasons.append(
                    f"{parameter['label']} is {parameter['value']:g} {parameter['unit']}, outside the "
                    f"hard limit of {parameter['criterion']}."
                )
    elif soft_failure:
        decision = "further_treatment"
        reasons.append(
            "The simulated water remains outside the preferred reuse criteria: "
            + ", ".join(parameter["label"] for parameter in failed)
            + "."
        )
        if sufficient_moisture:
            warnings.append(
                f"Soil moisture is already {soil_moisture_pct:.0f}%; postponing would also be reasonable, "
                "but quality criteria are not met yet."
            )
    elif volume_l < criteria["min_reuse_volume_l"]:
        decision = "further_treatment"
        reasons.append(
            f"Only {volume_l:.1f} L is available, below the configured minimum reuse volume of "
            f"{criteria['min_reuse_volume_l']:g} L."
        )
    elif sufficient_moisture:
        decision = "postponed"
        reasons.append(
            f"All configured quality criteria are met, but simulated soil moisture is "
            f"{soil_moisture_pct:.0f}% (threshold {criteria['soil_moisture_postpone_pct']:g}%). "
            "Irrigation would be unnecessary now."
        )
    else:
        decision = "permitted"
        reasons.append(
            "All configured quality criteria are met and simulated soil moisture is below the "
            "postponement threshold."
        )

    if passed:
        reasons.append(
            "Passed: " + ", ".join(f"{parameter['label']} {parameter['value']:g}" for parameter in passed) + "."
        )
    if failed and decision != "further_treatment":
        reasons.append(
            "Failed: " + ", ".join(f"{parameter['label']} {parameter['value']:g}" for parameter in failed) + "."
        )

    warnings.append(
        "Screening only: pH, TDS and turbidity do not establish microbiological safety. "
        "Simulated UV log-reduction is a calculated value, not a laboratory result."
    )
    if decision == "permitted" and any(
        parameter["key"] == "turbidity" for parameter in passed
    ):
        warnings.append(
            "If drip lines are used, verify emitter filtration requirements independently; "
            "turbidity within a screening band is not a guarantee against clogging."
        )

    return {
        "decision": decision,
        "label": DECISION_LABELS[decision],
        "next_action": NEXT_ACTIONS[decision],
        "permitted": decision == "permitted",
        "reasons": reasons,
        "warnings": warnings,
        "passed": passed,
        "failed": failed,
        "soil_moisture_pct": round(soil_moisture_pct, 1),
        "criteria": criteria,
        "treatment_complete": treatment_complete,
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
    }

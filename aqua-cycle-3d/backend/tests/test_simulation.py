from app.simulation.assumptions import default_criteria, load_assumptions
from app.simulation.decision import evaluate_water
from app.simulation.irrigation import compute_irrigation
from app.simulation.treatment import run_treatment


INITIAL = {"ph": 6.7, "tds": 620, "turbidity": 180, "volume": 90}


def test_treatment_is_deterministic():
    first = run_treatment(INITIAL, "Bathroom")
    second = run_treatment(INITIAL, "Bathroom")
    assert first["final"] == second["final"]
    assert first["stages"] == second["stages"]
    assert len(first["stages"]) == len(load_assumptions()["stages"])


def test_treatment_improves_quality_and_preserves_mass_balance():
    result = run_treatment(INITIAL, "Kitchen")
    assert result["final"]["turbidity_ntu"] < INITIAL["turbidity"]
    assert result["final"]["tds_ppm"] <= INITIAL["tds"]
    assert 6.5 <= result["final"]["ph"] <= 8.4
    assert result["final"]["volume_l"] < INITIAL["volume"]
    # Initial values are never mutated
    assert result["initial"]["turbidity_ntu"] == INITIAL["turbidity"]
    assert result["initial"]["volume_l"] == INITIAL["volume"]
    # Volume lost equals initial minus final
    assert abs(
        result["initial"]["volume_l"]
        - result["final"]["volume_l"]
        - result["summary"]["volume_lost_l"]
    ) < 0.01
    assert result["summary"]["log_reduction"] == 4.0


def test_stage_chain_is_continuous():
    result = run_treatment(INITIAL, "Laundry")
    stages = result["stages"]
    for previous, current in zip(stages, stages[1:]):
        assert previous["after"]["turbidity_ntu"] == current["before"]["turbidity_ntu"]
        assert previous["after"]["volume_l"] == current["before"]["volume_l"]
    assert stages[-1]["after"]["ph"] == result["final"]["ph"]


def test_clean_sample_is_permitted_with_dry_soil():
    clean = {"ph": 7.1, "tds_ppm": 240, "turbidity_ntu": 8, "volume_l": 60}
    decision = evaluate_water(
        **clean,
        treatment_complete=True,
        soil_moisture_pct=30,
        criteria=default_criteria(),
    )
    assert decision["decision"] == "permitted"
    assert decision["permitted"] is True
    assert "microbiological safety" in " ".join(decision["warnings"])


def test_wet_soil_postpones_irrigation():
    decision = evaluate_water(
        ph=7.1,
        tds_ppm=240,
        turbidity_ntu=8,
        volume_l=60,
        treatment_complete=True,
        soil_moisture_pct=85,
        criteria=default_criteria(),
    )
    assert decision["decision"] == "postponed"


def test_soft_failure_requests_further_treatment():
    decision = evaluate_water(
        ph=7.1,
        tds_ppm=800,
        turbidity_ntu=40,
        volume_l=60,
        treatment_complete=True,
        soil_moisture_pct=30,
        criteria=default_criteria(),
    )
    assert decision["decision"] == "further_treatment"
    assert {item["key"] for item in decision["failed"]} == {"tds", "turbidity"}


def test_hard_failure_requires_diversion():
    decision = evaluate_water(
        ph=9.4,
        tds_ppm=1800,
        turbidity_ntu=400,
        volume_l=60,
        treatment_complete=True,
        soil_moisture_pct=20,
        criteria=default_criteria(),
    )
    assert decision["decision"] == "diversion"
    assert decision["permitted"] is False


def test_incomplete_treatment_is_not_permitted():
    decision = evaluate_water(
        ph=7.0,
        tds_ppm=100,
        turbidity_ntu=2,
        volume_l=50,
        treatment_complete=False,
        soil_moisture_pct=20,
        criteria=default_criteria(),
    )
    assert decision["decision"] == "further_treatment"


def test_irrigation_requirement_and_limits():
    result = compute_irrigation(
        soil_moisture_pct=40,
        target_moisture_pct=75,
        area_m2=10,
        root_depth_mm=300,
        available_l=5000,
        efficiency=0.9,
        decision="permitted",
    )
    # 35% of a 300 mm root zone = 105 mm, i.e. 1050 L over 10 m² (1 mm = 1 L/m²)
    assert result["net_requirement_l"] == 1050.0
    assert result["requirement_l"] == 1166.67
    assert result["status"] == "permitted"
    assert result["applied_l"] == 1166.67

    limited = compute_irrigation(
        soil_moisture_pct=40,
        target_moisture_pct=75,
        area_m2=10,
        root_depth_mm=300,
        available_l=20,
        efficiency=0.9,
        decision="permitted",
    )
    assert limited["status"] == "insufficient"
    assert limited["applied_l"] == 20

    blocked = compute_irrigation(
        soil_moisture_pct=10,
        target_moisture_pct=75,
        area_m2=10,
        root_depth_mm=300,
        available_l=500,
        efficiency=0.9,
        decision="diversion",
    )
    assert blocked["status"] == "blocked"
    assert blocked["applied_l"] == 0

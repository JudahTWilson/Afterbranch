from dataclasses import replace
import pytest

from main import company
from stress import (
    break_even,
    sensitivity_analysis,
    failure_thresholds,
    optimize_workforce
)


def test_break_even_units():
    results = break_even(company)
    assert results["break_even_units"] == 882


def test_break_even_achievable():
    results = break_even(company)
    assert results["achievable"] is True


def test_margin_of_safety():
    results = break_even(company)
    assert results["margin_of_safety"] == 218


def test_unachievable_break_even():
    scenario = replace(company, monthly_demand=500)
    results = break_even(scenario)

    assert results["achievable"] is False


def test_negative_contribution():
    scenario = replace(company, selling_price=20)
    results = break_even(scenario)

    assert results["break_even_units"] is None
    assert results["achievable"] is False


def test_sensitivity_count():
    results = sensitivity_analysis(company)
    assert len(results) == 28


def test_sensitivity_sorting():
    results = sensitivity_analysis(company)

    changes = [
        abs(result["profit_change"])
        for result in results
    ]

    assert changes == sorted(changes, reverse=True)


def test_selling_price_threshold():
    results = failure_thresholds(company)

    assert results["minimum_selling_price"] == pytest.approx(
        74.090909, abs=0.0001
    )


def test_material_cost_threshold():
    results = failure_thresholds(company)

    assert results["maximum_material_cost"] == pytest.approx(
        40.909091, abs=0.0001
    )


def test_optimal_workforce():
    results = optimize_workforce(company)

    assert results[0]["employees"] == 11
    assert results[0]["profit"] == 14000


def test_workforce_scenario_count():
    results = optimize_workforce(company, max_employees=20)

    assert len(results) == 20


def test_invalid_workforce_limit():
    with pytest.raises(ValueError):
        optimize_workforce(company, max_employees=0)


def test_zero_production_thresholds():
    scenario = replace(company, monthly_demand=0)
    results = failure_thresholds(scenario)

    assert results["minimum_selling_price"] is None
    assert results["maximum_material_cost"] is None


def test_original_business_unchanged():
    original = replace(company)

    break_even(company)
    sensitivity_analysis(company)
    failure_thresholds(company)
    optimize_workforce(company)

    assert company == original
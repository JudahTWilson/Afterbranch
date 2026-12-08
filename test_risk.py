from dataclasses import replace
import pytest

from main import company
from risk import monte_carlo, compare_risk


def test_simulation_count():
    results = monte_carlo(company, iterations=100, seed=42)
    assert results["iterations"] == 100


def test_reproducibility():
    first = monte_carlo(company, iterations=100, seed=42)
    second = monte_carlo(company, iterations=100, seed=42)

    assert first == second


def test_loss_probability_range():
    results = monte_carlo(company, iterations=100, seed=42)

    assert 0 <= results["loss_probability"] <= 100


def test_profit_distribution():
    results = monte_carlo(company, iterations=100, seed=42)

    assert results["worst_outcome"] <= results["median_profit"]
    assert results["median_profit"] <= results["best_outcome"]


def test_percentile_order():
    results = monte_carlo(company, iterations=100, seed=42)

    assert (
        results["worst_outcome"]
        <= results["profit_5th_percentile"]
        <= results["profit_95th_percentile"]
        <= results["best_outcome"]
    )


def test_invalid_iterations():
    with pytest.raises(ValueError):
        monte_carlo(company, iterations=0)


def test_negative_iterations():
    with pytest.raises(ValueError):
        monte_carlo(company, iterations=-100)


def test_baseline_unchanged():
    original = replace(company)

    monte_carlo(company, iterations=100, seed=42)

    assert company == original


def test_scenario_comparison():
    scenarios = {
        "Baseline": company,
        "Hire Employee": replace(company, employees=11)
    }

    results = compare_risk(scenarios, iterations=100, seed=42)

    assert len(results) == 2
    assert results[0]["expected_profit"] >= results[1]["expected_profit"]


def test_guaranteed_loss():
    scenario = replace(company, monthly_demand=0)

    results = monte_carlo(scenario, iterations=100, seed=42)

    assert results["loss_probability"] == 100
    assert results["average_production"] == 0
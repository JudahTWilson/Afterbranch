from dataclasses import replace
from business import Business
from simulation import simulate
import pytest


@pytest.fixture
def company():
    return Business(
        name="Meridian Manufacturing",
        employees=10,
        monthly_demand=1200,
        production_per_employee=110,
        equipment_capacity=1500,
        supplier_capacity=1400,
        selling_price=85,
        material_cost=30,
        employee_salary=3500,
        fixed_expenses=13500
    )


def test_baseline_production(company):
    assert simulate(company)["production"] == 1100


def test_baseline_revenue(company):
    assert simulate(company)["revenue"] == 93500


def test_baseline_profit(company):
    assert simulate(company)["profit"] == 12000


def test_labor_bottleneck(company):
    assert simulate(company)["bottleneck"] == "Labor"


def test_hiring_employee(company):
    scenario = replace(company, employees=11)
    assert simulate(scenario)["profit"] == 14000


def test_supplier_disruption(company):
    scenario = replace(company, supplier_capacity=800)
    assert simulate(scenario)["production"] == 800
    assert simulate(scenario)["profit"] == -4500


def test_zero_demand(company):
    scenario = replace(company, monthly_demand=0)
    assert simulate(scenario)["revenue"] == 0


def test_baseline_unchanged(company):
    scenario = replace(company, employees=15)
    simulate(scenario)
    assert company.employees == 10

def test_invalid_employee_count(company):
    with pytest.raises(ValueError):
        replace(company, employees=-5)
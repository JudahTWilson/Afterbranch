from dataclasses import replace
from math import ceil

from business import Business
from simulation import simulate


def break_even(business: Business):
    contribution = business.selling_price - business.material_cost

    fixed_costs = (
        business.employees * business.employee_salary
        + business.fixed_expenses
    )

    results = simulate(business)
    production = results["production"]

    if contribution <= 0:
        return {
            "break_even_units": None,
            "achievable": False,
            "margin_of_safety": None
        }

    required_units = ceil(fixed_costs / contribution)

    return {
        "break_even_units": required_units,
        "achievable": production >= required_units,
        "margin_of_safety": production - required_units
    }


def sensitivity_analysis(business: Business):
    baseline_profit = simulate(business)["profit"]

    variables = {
        "Customer Demand": "monthly_demand",
        "Supplier Capacity": "supplier_capacity",
        "Equipment Capacity": "equipment_capacity",
        "Material Cost": "material_cost",
        "Employee Salary": "employee_salary",
        "Selling Price": "selling_price",
        "Fixed Expenses": "fixed_expenses"
    }

    results = []

    for label, attribute in variables.items():
        original = getattr(business, attribute)

        for change in [-0.20, -0.10, 0.10, 0.20]:
            new_value = original * (1 + change)

            if isinstance(original, int):
                new_value = round(new_value)

            scenario = replace(
                business,
                **{attribute: new_value}
            )

            profit = simulate(scenario)["profit"]

            results.append({
                "variable": label,
                "change_percent": change * 100,
                "profit": profit,
                "profit_change": profit - baseline_profit,
                "unprofitable": profit < 0
            })

    return sorted(
        results,
        key=lambda result: abs(result["profit_change"]),
        reverse=True
    )


def failure_thresholds(business: Business):
    fixed_costs = (
        business.employees * business.employee_salary
        + business.fixed_expenses
    )

    production = simulate(business)["production"]
    breakeven = break_even(business)

    if production == 0:
        minimum_price = None
        maximum_material_cost = None
    else:
        minimum_price = (
            business.material_cost + fixed_costs / production
        )

        maximum_material_cost = (
            business.selling_price - fixed_costs / production
        )

    return {
        "minimum_demand": breakeven["break_even_units"],
        "minimum_supplier_capacity": breakeven["break_even_units"],
        "minimum_selling_price": minimum_price,
        "maximum_material_cost": maximum_material_cost
    }


def optimize_workforce(business: Business, max_employees=30):
    if type(max_employees) is not int or max_employees < 1:
        raise ValueError("Maximum employees must be a positive integer")

    results = []

    for employees in range(1, max_employees + 1):
        scenario = replace(business, employees=employees)
        simulation = simulate(scenario)

        results.append({
            "employees": employees,
            "production": simulation["production"],
            "profit": simulation["profit"],
            "unfulfilled_demand": simulation["unfulfilled_demand"]
        })

    return sorted(
        results,
        key=lambda result: result["profit"],
        reverse=True
    )
import random
from dataclasses import replace
from statistics import mean, median
from business import Business
from simulation import simulate


def monte_carlo(business: Business, iterations=10000, seed=None):
    if type(iterations) is not int or iterations < 1:
        raise ValueError("Iterations must be a positive integer")

    rng = random.Random(seed)
    profits = []
    production = []
    losses = 0

    for _ in range(iterations):
        scenario = replace(
            business,
            monthly_demand=max(
                0, round(rng.gauss(
                    business.monthly_demand,
                    business.monthly_demand * 0.15
                ))
            ),
            supplier_capacity=max(
                0, round(rng.gauss(
                    business.supplier_capacity,
                    business.supplier_capacity * 0.20
                ))
            ),
            material_cost=max(
                0, rng.gauss(
                    business.material_cost,
                    business.material_cost * 0.10
                )
            )
        )

        results = simulate(scenario)

        profits.append(results["profit"])
        production.append(results["production"])

        if results["profit"] < 0:
            losses += 1

    profits.sort()

    return {
        "iterations": iterations,
        "expected_profit": mean(profits),
        "median_profit": median(profits),
        "best_outcome": max(profits),
        "worst_outcome": min(profits),
        "profit_5th_percentile": profits[int((iterations - 1) * 0.05)],
        "profit_95th_percentile": profits[int((iterations - 1) * 0.95)],
        "loss_probability": losses / iterations * 100,
        "average_production": mean(production)
    }


def compare_risk(scenarios, iterations=10000, seed=42):
    comparisons = []

    for name, business in scenarios.items():
        results = monte_carlo(business, iterations, seed)

        comparisons.append({
            "scenario": name,
            **results
        })

    return sorted(
        comparisons,
        key=lambda result: result["expected_profit"],
        reverse=True
    )
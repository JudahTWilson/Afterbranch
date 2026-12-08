from dataclasses import replace
from business import Business
from simulation import simulate
from risk import monte_carlo, compare_risk


company = Business(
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


def display_results(title, results):
    print(f"\n--- {title} ---")
    print(f"Production: {results['production']:,} units")
    print(f"Unfulfilled demand: {results['unfulfilled_demand']:,} units")
    print(f"Revenue: ${results['revenue']:,.2f}")
    print(f"Expenses: ${results['expenses']:,.2f}")
    print(f"Profit: ${results['profit']:,.2f}")
    print(f"Profit margin: {results['profit_margin']:.2f}%")
    print(f"Bottleneck: {results['bottleneck']}")


def display_risk(results):
    print(f"Simulations: {results['iterations']:,}")
    print(f"Expected profit: ${results['expected_profit']:,.2f}")
    print(f"Median profit: ${results['median_profit']:,.2f}")
    print(f"Best outcome: ${results['best_outcome']:,.2f}")
    print(f"Worst outcome: ${results['worst_outcome']:,.2f}")
    print(f"5th percentile: ${results['profit_5th_percentile']:,.2f}")
    print(f"95th percentile: ${results['profit_95th_percentile']:,.2f}")
    print(f"Probability of loss: {results['loss_probability']:.2f}%")
    print(f"Average production: {results['average_production']:,.0f}")


def main():
    baseline = simulate(company)

    scenarios = {
        "Current Operations": company,
        "Hire One Employee": replace(company, employees=11),
        "Hire Two Employees": replace(company, employees=12),
        "Supplier Disruption": replace(company, supplier_capacity=800),
        "Demand Surge": replace(company, monthly_demand=1800)
    }

    print("=" * 70)
    print("AFTERBRANCH - Business Decision Simulator")
    print("Version 0.3")
    print("=" * 70)

    for name, scenario in scenarios.items():
        results = simulate(scenario)
        display_results(name, results)

        difference = results["profit"] - baseline["profit"]
        print(f"Profit change: ${difference:+,.2f}")

    print("\n" + "=" * 70)
    print("AFTERBRANCH - MONTE CARLO RISK ANALYSIS")
    print("=" * 70)

    risk = monte_carlo(company, iterations=10000, seed=42)
    display_risk(risk)

    print("\n" + "=" * 70)
    print("AFTERBRANCH - SCENARIO RISK COMPARISON")
    print("=" * 70)

    comparisons = compare_risk(scenarios)

    print(f"{'Scenario':<25}{'Expected Profit':>20}{'Loss Risk':>15}")
    print("-" * 70)

    for result in comparisons:
        print(
            f"{result['scenario']:<25}"
            f"${result['expected_profit']:>19,.2f}"
            f"{result['loss_probability']:>14.2f}%"
        )

    best = comparisons[0]

    safest = min(
        comparisons,
        key=lambda result: result["loss_probability"]
    )

    print("\n--- DECISION INSIGHTS ---")
    print(f"Highest expected profit: {best['scenario']}")
    print(f"Lowest probability of loss: {safest['scenario']}")


if __name__ == "__main__":
    main()
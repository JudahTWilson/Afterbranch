from dataclasses import replace
from business import Business
from simulation import simulate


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


baseline = simulate(company)

scenarios = {
    "Current Operations": company,
    "Hire One Employee": replace(company, employees=11),
    "Hire Two Employees": replace(company, employees=12),
    "Supplier Disruption": replace(company, supplier_capacity=800),
    "Demand Surge": replace(company, monthly_demand=1800)
}

print("AFTERBRANCH - Business Decision Simulator")

for name, scenario in scenarios.items():
    results = simulate(scenario)
    display_results(name, results)

    difference = results["profit"] - baseline["profit"]

    print(f"Profit change: ${difference:+,.2f}")
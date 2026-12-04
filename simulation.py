from business import Business


def simulate(business: Business):
    labor_capacity = (
        business.employees * business.production_per_employee
    )

    constraints = {
        "Labor": labor_capacity,
        "Equipment": business.equipment_capacity,
        "Suppliers": business.supplier_capacity,
        "Customer demand": business.monthly_demand
    }

    production = min(constraints.values())

    bottlenecks = [
        name for name, capacity in constraints.items()
        if capacity == production
    ]

    revenue = production * business.selling_price
    payroll = business.employees * business.employee_salary
    materials = production * business.material_cost

    expenses = payroll + materials + business.fixed_expenses
    profit = revenue - expenses

    return {
        "production": production,
        "unfulfilled_demand": business.monthly_demand - production,
        "revenue": revenue,
        "expenses": expenses,
        "profit": profit,
        "profit_margin": profit / revenue * 100 if revenue else 0,
        "bottleneck": ", ".join(bottlenecks)
    }
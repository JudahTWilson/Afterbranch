from dataclasses import dataclass


@dataclass
class Business:
    name: str
    employees: int
    monthly_demand: int
    production_per_employee: int
    equipment_capacity: int
    supplier_capacity: int
    selling_price: float
    material_cost: float
    employee_salary: float
    fixed_expenses: float
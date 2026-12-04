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

    def __post_init__(self):
        for name, value in vars(self).items():
            if name != "name" and value < 0:
                raise ValueError(f"{name} cannot be negative")

        if not self.name.strip():
            raise ValueError("Business name cannot be empty")
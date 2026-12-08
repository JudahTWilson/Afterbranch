from dataclasses import asdict, replace

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator

from business import Business
from main import company
from simulation import simulate
from risk import monte_carlo, compare_risk
from stress import (
    break_even,
    failure_thresholds,
    sensitivity_analysis,
    optimize_workforce
)

from persistence_api import build_router


app = FastAPI(
    title="Afterbranch API",
    description=(
        "Business simulation, decision intelligence, "
        "risk analysis and persistent business management."
    ),
    version="0.8.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "DELETE"
    ],
    allow_headers=["Content-Type"]
)


class BusinessInput(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False
    )

    name: str = Field(
        min_length=1,
        max_length=100
    )

    employees: int = Field(
        ge=0,
        le=1000000
    )

    monthly_demand: int = Field(
        ge=0,
        le=1000000000
    )

    production_per_employee: int = Field(
        ge=0,
        le=1000000000
    )

    equipment_capacity: int = Field(
        ge=0,
        le=1000000000
    )

    supplier_capacity: int = Field(
        ge=0,
        le=1000000000
    )

    selling_price: float = Field(
        ge=0,
        le=1000000000
    )

    material_cost: float = Field(
        ge=0,
        le=1000000000
    )

    employee_salary: float = Field(
        ge=0,
        le=1000000000
    )

    fixed_expenses: float = Field(
        ge=0,
        le=1000000000
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError(
                "Business name cannot be empty"
            )

        return value


class RiskInput(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False
    )

    business: BusinessInput

    iterations: int = Field(
        default=10000,
        ge=1,
        le=50000
    )

    seed: int = 42


class StressInput(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False
    )

    business: BusinessInput

    max_employees: int = Field(
        default=30,
        ge=1,
        le=1000
    )


def create_business(data: BusinessInput):
    return Business(**data.model_dump())


def stress_report(
    business: Business,
    max_employees: int = 30
):
    return {
        "break_even": break_even(business),

        "failure_thresholds":
            failure_thresholds(business),

        "sensitivity":
            sensitivity_analysis(business),

        "workforce":
            optimize_workforce(
                business,
                max_employees=max_employees
            )
    }


def scenario_report(
    business: Business,
    iterations: int = 10000,
    seed: int = 42
):
    scenarios = {
        "Current business": business,

        "Hire one employee": replace(
            business,
            employees=business.employees + 1
        ),

        "Hire two employees": replace(
            business,
            employees=business.employees + 2
        ),

        "Supplier disruption": replace(
            business,
            supplier_capacity=int(
                business.supplier_capacity * 0.60
            )
        ),

        "Demand surge": replace(
            business,
            monthly_demand=int(
                business.monthly_demand * 1.50
            )
        )
    }

    results = []

    for name, model in scenarios.items():

        result = monte_carlo(
            model,
            iterations=iterations,
            seed=seed
        )

        results.append({
            "scenario": name,
            **result
        })

    results.sort(
        key=lambda item: item["expected_profit"],
        reverse=True
    )

    return results


@app.get("/")
def home():
    return {
        "application": "Afterbranch",
        "message": "Afterbranch API",
        "version": "0.8.0",
        "status": "operational"
    }


@app.get("/business")
def get_default_business():
    return asdict(company)


@app.get("/simulation")
def get_simulation():
    return simulate(company)


@app.post("/simulation")
def custom_simulation(data: BusinessInput):

    business = create_business(data)

    return simulate(business)


@app.get("/risk")
def get_risk():

    return monte_carlo(
        company,
        iterations=10000,
        seed=42
    )


@app.post("/risk")
def custom_risk(data: RiskInput):

    business = create_business(data.business)

    return monte_carlo(
        business,
        iterations=data.iterations,
        seed=data.seed
    )


@app.get("/stress")
def get_stress():

    return stress_report(company)


@app.post("/stress")
def custom_stress(data: StressInput):

    business = create_business(data.business)

    return stress_report(
        business,
        max_employees=data.max_employees
    )


@app.post("/compare")
def compare_scenarios(data: RiskInput):

    business = create_business(data.business)

    return scenario_report(
        business,
        iterations=data.iterations,
        seed=data.seed
    )


app.include_router(
    build_router(
        BusinessInput,
        RiskInput,
        create_business,
        stress_report
    )
)
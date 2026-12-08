from dataclasses import asdict, replace

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ConfigDict

from business import Business
from main import company
from simulation import simulate
from risk import monte_carlo, compare_risk
from stress import (
    break_even,
    sensitivity_analysis,
    failure_thresholds,
    optimize_workforce
)


app = FastAPI(
    title="Afterbranch API",
    description="Business decision intelligence and stress testing",
    version="0.5.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


class BusinessInput(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False
    )

    name: str = Field(min_length=1, max_length=100)
    employees: int = Field(ge=0, le=100000)
    monthly_demand: int = Field(ge=0, le=1000000000)
    production_per_employee: int = Field(ge=0, le=1000000)
    equipment_capacity: int = Field(ge=0, le=1000000000)
    supplier_capacity: int = Field(ge=0, le=1000000000)
    selling_price: float = Field(ge=0, le=1000000000)
    material_cost: float = Field(ge=0, le=1000000000)
    employee_salary: float = Field(ge=0, le=1000000000)
    fixed_expenses: float = Field(ge=0, le=1000000000)


class RiskInput(BaseModel):
    business: BusinessInput
    iterations: int = Field(default=10000, ge=1, le=50000)
    seed: int = 42


class StressInput(BaseModel):
    business: BusinessInput
    max_employees: int = Field(default=30, ge=1, le=1000)


def create_business(data: BusinessInput):
    return Business(**data.model_dump())


def stress_report(business, max_employees=30):
    return {
        "break_even": break_even(business),
        "failure_thresholds": failure_thresholds(business),
        "sensitivity": sensitivity_analysis(business),
        "workforce": optimize_workforce(
            business, max_employees=max_employees
        )
    }


@app.get("/")
def home():
    return {
        "application": "Afterbranch",
        "version": "0.5.0",
        "status": "operational"
    }


@app.get("/business")
def get_business():
    return asdict(company)


@app.get("/simulation")
def get_simulation():
    return simulate(company)


@app.get("/risk")
def get_risk():
    return monte_carlo(company, iterations=10000, seed=42)


@app.get("/stress")
def get_stress():
    return stress_report(company)


@app.post("/simulation")
def run_simulation(data: BusinessInput):
    business = create_business(data)
    return simulate(business)


@app.post("/risk")
def run_risk(data: RiskInput):
    business = create_business(data.business)

    return monte_carlo(
        business,
        iterations=data.iterations,
        seed=data.seed
    )


@app.post("/stress")
def run_stress(data: StressInput):
    business = create_business(data.business)

    return stress_report(
        business,
        max_employees=data.max_employees
    )


@app.post("/compare")
def run_comparison(data: RiskInput):
    business = create_business(data.business)

    scenarios = {
        "Current Operations": business,
        "Hire One Employee": replace(
            business, employees=business.employees + 1
        ),
        "Hire Two Employees": replace(
            business, employees=business.employees + 2
        ),
        "Supplier Disruption": replace(
            business,
            supplier_capacity=round(
                business.supplier_capacity * 0.60
            )
        ),
        "Demand Surge": replace(
            business,
            monthly_demand=round(
                business.monthly_demand * 1.50
            )
        )
    }

    return compare_risk(
        scenarios,
        iterations=data.iterations,
        seed=data.seed
    )
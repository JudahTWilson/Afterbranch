from dataclasses import replace

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from simulation import simulate
from risk import monte_carlo, compare_risk

import repository


def build_router(
    BusinessInput,
    RiskInput,
    create_business_model,
    stress_report
):
    router = APIRouter(
        prefix="/businesses",
        tags=["Saved Businesses"]
    )

    def serialize_business(business):
        return {
            "id": business.id,
            "name": business.name,
            "configuration": business.configuration,
            "created_at": business.created_at,
            "updated_at": business.updated_at
        }

    def serialize_history(history):
        return {
            "id": history.id,
            "business_id": history.business_id,
            "business_snapshot": history.business_snapshot,
            "simulation": history.simulation_results,
            "risk": history.risk_results,
            "stress": history.stress_results,
            "scenarios": history.scenario_results,
            "created_at": history.created_at
        }

    def require_business(db, business_id):
        business = repository.get_business(
            db, business_id
        )

        if business is None:
            raise HTTPException(
                status_code=404,
                detail="Business not found"
            )

        return business

    def validate_configuration(data):
        configuration = data.model_dump()
        configuration["name"] = (
            configuration["name"].strip()
        )

        if not configuration["name"]:
            raise HTTPException(
                status_code=422,
                detail="Business name cannot be empty"
            )

        return configuration

    @router.get("")
    def list_saved_businesses(
        db: Session = Depends(get_db)
    ):
        businesses = repository.list_businesses(db)

        return [
            serialize_business(business)
            for business in businesses
        ]

    @router.post("", status_code=201)
    def create_saved_business(
        data: BusinessInput,
        db: Session = Depends(get_db)
    ):
        configuration = validate_configuration(data)

        business = repository.create_business(
            db, configuration
        )

        return serialize_business(business)

    @router.get("/{business_id}")
    def retrieve_saved_business(
        business_id: int,
        db: Session = Depends(get_db)
    ):
        business = require_business(
            db, business_id
        )

        return serialize_business(business)

    @router.put("/{business_id}")
    def update_saved_business(
        business_id: int,
        data: BusinessInput,
        db: Session = Depends(get_db)
    ):
        configuration = validate_configuration(data)

        business = repository.update_business(
            db,
            business_id,
            configuration
        )

        if business is None:
            raise HTTPException(
                status_code=404,
                detail="Business not found"
            )

        return serialize_business(business)

    @router.delete("/{business_id}")
    def remove_saved_business(
        business_id: int,
        db: Session = Depends(get_db)
    ):
        deleted = repository.delete_business(
            db, business_id
        )

        if not deleted:
            raise HTTPException(
                status_code=404,
                detail="Business not found"
            )

        return {
            "message": "Business deleted",
            "id": business_id
        }

    @router.post(
        "/{business_id}/analyze",
        status_code=201
    )
    def analyze_saved_business(
        business_id: int,
        data: RiskInput,
        db: Session = Depends(get_db)
    ):
        require_business(db, business_id)

        configuration = validate_configuration(
            data.business
        )

        validated = BusinessInput(**configuration)

        model = create_business_model(validated)

        simulation = simulate(model)

        risk = monte_carlo(
            model,
            iterations=data.iterations,
            seed=data.seed
        )

        stress = stress_report(model)

        scenario_models = {
            "Current business": model,

            "Hire one employee": replace(
                model,
                employees=model.employees + 1
            ),

            "Hire two employees": replace(
                model,
                employees=model.employees + 2
            ),

            "Supplier disruption": replace(
                model,
                supplier_capacity=int(
                    model.supplier_capacity * 0.60
                )
            ),

            "Demand surge": replace(
                model,
                monthly_demand=int(
                    model.monthly_demand * 1.50
                )
            )
        }

        scenarios = []

        for name, scenario_model in scenario_models.items():
            result = monte_carlo(
                scenario_model,
                iterations=data.iterations,
                seed=data.seed
            )

            scenarios.append({
                "scenario": name,
                **result
            })

        scenarios.sort(
            key=lambda item: item["expected_profit"],
            reverse=True
        )

        history = repository.save_simulation(
            db,
            business_id,
            configuration,
            simulation,
            risk,
            stress,
            scenarios
        )

        return serialize_history(history)

    @router.get("/{business_id}/history")
    def retrieve_simulation_history(
        business_id: int,
        db: Session = Depends(get_db)
    ):
        require_business(db, business_id)

        history = repository.get_simulation_history(
            db, business_id
        )

        return [
            serialize_history(record)
            for record in history
        ]

    return router
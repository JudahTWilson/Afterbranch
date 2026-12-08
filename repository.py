from sqlalchemy import select
from sqlalchemy.orm import Session

from models import SavedBusiness, SimulationHistory


def list_businesses(db: Session):
    statement = select(SavedBusiness).order_by(
        SavedBusiness.updated_at.desc()
    )

    return list(db.scalars(statement).all())


def get_business(db: Session, business_id: int):
    return db.get(SavedBusiness, business_id)


def create_business(db: Session, configuration: dict):
    business = SavedBusiness(
        name=configuration["name"],
        configuration=configuration
    )

    db.add(business)
    db.commit()
    db.refresh(business)

    return business


def update_business(
    db: Session,
    business_id: int,
    configuration: dict
):
    business = get_business(db, business_id)

    if business is None:
        return None

    business.name = configuration["name"]
    business.configuration = configuration

    db.commit()
    db.refresh(business)

    return business


def delete_business(db: Session, business_id: int):
    business = get_business(db, business_id)

    if business is None:
        return False

    db.delete(business)
    db.commit()

    return True


def save_simulation(
    db: Session,
    business_id: int,
    snapshot: dict,
    simulation: dict,
    risk: dict,
    stress: dict,
    scenarios: list
):
    history = SimulationHistory(
        business_id=business_id,
        business_snapshot=snapshot,
        simulation_results=simulation,
        risk_results=risk,
        stress_results=stress,
        scenario_results=scenarios
    )

    db.add(history)
    db.commit()
    db.refresh(history)

    return history


def get_simulation_history(
    db: Session,
    business_id: int
):
    statement = (
        select(SimulationHistory)
        .where(
            SimulationHistory.business_id == business_id
        )
        .order_by(
            SimulationHistory.created_at.desc()
        )
    )

    return list(db.scalars(statement).all())
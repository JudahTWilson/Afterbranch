from dataclasses import asdict

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from database import Base
from main import company

from repository import (
    create_business,
    get_business,
    list_businesses,
    update_business,
    delete_business,
    save_simulation,
    get_simulation_history
)


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, record):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)

    Session = sessionmaker(bind=engine)
    session = Session()

    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def test_create_business(db):
    business = create_business(db, asdict(company))

    assert business.id is not None
    assert business.name == company.name


def test_get_business(db):
    business = create_business(db, asdict(company))
    result = get_business(db, business.id)

    assert result.name == company.name


def test_list_businesses(db):
    create_business(db, asdict(company))
    create_business(db, asdict(company))

    assert len(list_businesses(db)) == 2


def test_update_business(db):
    business = create_business(db, asdict(company))

    configuration = asdict(company)
    configuration["employees"] = 15

    updated = update_business(
        db, business.id, configuration
    )

    assert updated.configuration["employees"] == 15


def test_delete_business(db):
    business = create_business(db, asdict(company))
    business_id = business.id

    assert delete_business(db, business_id)
    assert get_business(db, business_id) is None


def test_missing_business(db):
    assert get_business(db, 9999) is None


def test_missing_business_update(db):
    result = update_business(
        db, 9999, asdict(company)
    )

    assert result is None


def test_missing_business_delete(db):
    assert delete_business(db, 9999) is False


def test_save_simulation(db):
    business = create_business(db, asdict(company))

    history = save_simulation(
        db,
        business.id,
        asdict(company),
        {"profit": 12000},
        {"loss_probability": 7.85},
        {"break_even_units": 882},
        []
    )

    assert history.id is not None
    assert history.simulation_results["profit"] == 12000


def test_simulation_history(db):
    business = create_business(db, asdict(company))

    save_simulation(
        db,
        business.id,
        asdict(company),
        {"profit": 12000},
        {},
        {},
        []
    )

    history = get_simulation_history(db, business.id)

    assert len(history) == 1
    assert history[0].business_id == business.id


def test_cascade_delete(db):
    business = create_business(db, asdict(company))
    business_id = business.id

    save_simulation(
        db,
        business_id,
        asdict(company),
        {},
        {},
        {},
        []
    )

    delete_business(db, business_id)

    assert get_simulation_history(db, business_id) == []
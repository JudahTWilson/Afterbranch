from fastapi.testclient import TestClient
from dataclasses import asdict

from api import app
from main import company


client = TestClient(app)


def test_home():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["application"] == "Afterbranch"


def test_business():
    response = client.get("/business")
    assert response.status_code == 200
    assert response.json()["employees"] == 10


def test_simulation():
    response = client.get("/simulation")
    assert response.status_code == 200
    assert response.json()["profit"] == 12000


def test_risk():
    response = client.get("/risk")
    assert response.status_code == 200
    assert response.json()["iterations"] == 10000


def test_stress():
    response = client.get("/stress")
    assert response.status_code == 200
    assert response.json()["break_even"]["break_even_units"] == 882


def test_custom_simulation():
    data = asdict(company)
    data["employees"] = 11

    response = client.post("/simulation", json=data)

    assert response.status_code == 200
    assert response.json()["profit"] == 14000


def test_invalid_business():
    data = asdict(company)
    data["employees"] = -5

    response = client.post("/simulation", json=data)

    assert response.status_code == 422


def test_custom_risk():
    response = client.post("/risk", json={
        "business": asdict(company),
        "iterations": 100,
        "seed": 42
    })

    assert response.status_code == 200
    assert response.json()["iterations"] == 100


def test_invalid_iterations():
    response = client.post("/risk", json={
        "business": asdict(company),
        "iterations": 0
    })

    assert response.status_code == 422


def test_custom_stress():
    response = client.post("/stress", json={
        "business": asdict(company),
        "max_employees": 20
    })

    assert response.status_code == 200
    assert len(response.json()["workforce"]) == 20


def test_scenario_comparison():
    response = client.post("/compare", json={
        "business": asdict(company),
        "iterations": 100,
        "seed": 42
    })

    assert response.status_code == 200
    assert len(response.json()) == 5


def test_unknown_field():
    data = asdict(company)
    data["invalid_field"] = 123

    response = client.post("/simulation", json=data)

    assert response.status_code == 422
from datetime import date

import pytest

from fastapi.testclient import TestClient

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app


TEST_DATABASE_URL = "sqlite://"


@pytest.fixture
def client():

    # create a new in memory SQLite database
    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    # create the database tables
    Base.metadata.create_all(bind=engine)

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )

    def override_get_db():
        db = TestingSessionLocal()

        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        # create a test client for sending API requests
        with TestClient(app) as test_client:
            yield test_client

    finally:
        app.dependency_overrides.clear()

        # remove the temporary database
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def sample_expense():

    return {
        "description": "Groceries",
        "amount_cents": 4500,
        "category": "Food",
        "transaction_type": "expense",
        "transaction_date": "2026-12-10",
    }


def sample_income():

    return {
        "description": "Part-time wages",
        "amount_cents": 100000,
        "category": "Salary",
        "transaction_type": "income",
        "transaction_date": "2026-12-10",
    }


def test_health_endpoint(client):

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy"
    }


def test_create_transaction(client):

    response = client.post(
        "/transactions",
        json=sample_expense()
    )

    assert response.status_code == 201

    data = response.json()

    assert data["id"] == 1
    assert data["description"] == "Groceries"
    assert data["amount_cents"] == 4500
    assert data["transaction_type"] == "expense"


def test_get_transactions(client):

    client.post(
        "/transactions",
        json=sample_expense()
    )

    client.post(
        "/transactions",
        json=sample_income()
    )

    response = client.get("/transactions")

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 2

    assert data[0]["description"] == "Groceries"
    assert data[1]["description"] == "Part-time wages"


def test_get_single_transaction(client):

    create_response = client.post(
        "/transactions",
        json=sample_expense()
    )

    transaction_id = create_response.json()["id"]

    response = client.get(
        f"/transactions/{transaction_id}"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["id"] == transaction_id
    assert data["description"] == "Groceries"


def test_update_transaction(client):

    create_response = client.post(
        "/transactions",
        json=sample_expense()
    )

    transaction_id = create_response.json()["id"]

    updated_transaction = {
        "description": "Weekly groceries",
        "amount_cents": 6500,
        "category": "Food",
        "transaction_type": "expense",
        "transaction_date": "2026-12-11",
    }

    response = client.put(
        f"/transactions/{transaction_id}",
        json=updated_transaction
    )

    assert response.status_code == 200

    data = response.json()

    assert data["description"] == "Weekly groceries"
    assert data["amount_cents"] == 6500

    # retrieve the record again to confirm the changes were saved to the database
    check_response = client.get(
        f"/transactions/{transaction_id}"
    )

    assert check_response.status_code == 200
    assert check_response.json()["amount_cents"] == 6500

def test_delete_transaction(client):

    create_response = client.post(
        "/transactions",
        json=sample_expense()
    )

    transaction_id = create_response.json()["id"]

    response = client.delete(
        f"/transactions/{transaction_id}"
    )

    assert response.status_code == 200

    assert response.json() == {
        "message": "Transaction deleted successfully"
    }

    # check that the record doesnt exist anymore
    get_response = client.get(
        f"/transactions/{transaction_id}"
    )

    assert get_response.status_code == 404

def test_transaction_not_found(client):

    response = client.get("/transactions/9999")

    assert response.status_code == 404

    assert response.json() == {
        "detail": "Transaction not found"
    }

def test_invalid_amount(client):

    transaction = sample_expense()

    transaction["amount_cents"] = -500

    response = client.post(
        "/transactions",
        json=transaction
    )

    assert response.status_code == 422


    get_response = client.get("/transactions")

    assert get_response.json() == []

def test_invalid_transaction_type(client):

    transaction = sample_expense()

    transaction["transaction_type"] = "transfer"

    response = client.post(
        "/transactions",
        json=transaction
    )

    assert response.status_code == 422

def test_monthly_analysis(client):

    # add income
    income_response = client.post(
        "/transactions",
        json=sample_income()
    )

    assert income_response.status_code == 201

    # add an expense
    expense_response = client.post(
        "/transactions",
        json=sample_expense()
    )

    assert expense_response.status_code == 201

    # request December financial analysis
    response = client.get(
        "/analysis/monthly",
        params={
            "year": 2026,
            "month": 12,
            "budget_cents": 40000,
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["transaction_count"] == 2

    assert data["income_cents"] == 100000
    assert data["expenses_cents"] == 4500

    assert data["balance_cents"] == 95500

    assert data["category_spending"]["Food"] == 4500

    assert data["budget_analysis"]["budget_cents"] == 40000
    assert data["budget_analysis"]["remaining_cents"] == 35500
    assert data["budget_analysis"]["status"] == "within_budget"

def test_invalid_analysis_month(client):

    response = client.get(
        "/analysis/monthly",
        params={
            "year": 2026,
            "month": 13,
            "budget_cents": 40000,
        }
    )

    assert response.status_code == 422

def test_transaction_persistence(client):

    transaction = sample_expense()

    create_response = client.post(
        "/transactions",
        json=transaction
    )

    assert create_response.status_code == 201

    transaction_id = create_response.json()["id"]

    response = client.get(
        f"/transactions/{transaction_id}"
    )

    assert response.status_code == 200

    assert response.json()["id"] == transaction_id
    assert response.json()["amount_cents"] == 4500
import os

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import select
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Transaction
from schemas import TransactionCreate, TransactionResponse

from budget_analysis import generate_monthly_summary


Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="BudgetWise API",
    version="1.0.0"
)


allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


frontend_url = os.getenv("FRONTEND_URL", "")

if frontend_url:
    for url in frontend_url.split(","):
        url = url.strip().rstrip("/")

        if url and url not in allowed_origins:
            allowed_origins.append(url)


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to the BudgetWise API!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.post(
    "/transactions",
    response_model=TransactionResponse,
    status_code=201
)
def create_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db)
):
    new_transaction = Transaction(
        **transaction.model_dump()
    )

    db.add(new_transaction)
    db.commit()
    db.refresh(new_transaction)

    return new_transaction


@app.get(
    "/transactions",
    response_model=list[TransactionResponse]
)
def get_transactions(
    db: Session = Depends(get_db)
):
    transactions = db.scalars(
        select(Transaction).order_by(Transaction.id)
    ).all()

    return transactions


@app.get(
    "/transactions/{transaction_id}",
    response_model=TransactionResponse
)
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db)
):
    transaction = db.get(Transaction, transaction_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    return transaction


@app.put(
    "/transactions/{transaction_id}",
    response_model=TransactionResponse
)
def update_transaction(
    transaction_id: int,
    updated_data: TransactionCreate,
    db: Session = Depends(get_db)
):
    transaction = db.get(Transaction, transaction_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    for field, value in updated_data.model_dump().items():
        setattr(transaction, field, value)

    db.commit()
    db.refresh(transaction)

    return transaction


@app.delete("/transactions/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db)
):
    transaction = db.get(Transaction, transaction_id)

    if transaction is None:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    db.delete(transaction)
    db.commit()

    return {
        "message": "Transaction deleted successfully"
    }


# --------------------------------------------------
# Monthly budget analysis
# --------------------------------------------------

@app.get("/analysis/monthly")
def get_monthly_analysis(
    year: int = Query(ge=2000, le=2100),
    month: int = Query(ge=1, le=12),
    budget_cents: int = Query(gt=0),
    db: Session = Depends(get_db)
):
    transactions = db.scalars(
        select(Transaction)
    ).all()

    summary = generate_monthly_summary(
        transactions=transactions,
        year=year,
        month=month,
        budget_cents=budget_cents
    )

    return summary
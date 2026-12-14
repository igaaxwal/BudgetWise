#test_budget_analysis.py
from datetime import date
from types import SimpleNamespace

import pytest

from budget_analysis import (
    calculate_total,
    calculate_balance,
    filter_monthly_transactions,
    calculate_category_spending,
    analyse_budget,
    generate_monthly_summary
)


def make_transaction(
    amount_cents,
    transaction_type,
    category="Other",
    transaction_date=date(2026, 12, 1)
):
    return SimpleNamespace(
        amount_cents=amount_cents,
        transaction_type=transaction_type,
        category=category,
        transaction_date=transaction_date
    )


def test_calculate_total_income():
    transactions = [
        make_transaction(100000, "income"),
        make_transaction(50000, "income"),
        make_transaction(20000, "expense")
    ]

    result = calculate_total(
        transactions,
        "income"
    )

    assert result == 150000


def test_calculate_total_expenses():
    transactions = [
        make_transaction(3000, "expense"),
        make_transaction(2000, "expense"),
        make_transaction(10000, "income")
    ]

    result = calculate_total(
        transactions,
        "expense"
    )

    assert result == 5000


def test_calculate_balance():
    transactions = [
        make_transaction(100000, "income"),
        make_transaction(35000, "expense")
    ]

    assert calculate_balance(transactions) == 65000


def test_filter_monthly_transactions():
    transactions = [
        make_transaction(
            5000,
            "expense",
            transaction_date=date(2026, 12, 5)
        ),
        make_transaction(
            3000,
            "expense",
            transaction_date=date(2026, 11, 5)
        )
    ]

    result = filter_monthly_transactions(
        transactions,
        2026,
        12
    )

    assert len(result) == 1
    assert result[0].amount_cents == 5000


def test_invalid_month():
    with pytest.raises(ValueError):
        filter_monthly_transactions(
            [],
            2026,
            13
        )


def test_category_spending():
    transactions = [
        make_transaction(2000, "expense", "Food"),
        make_transaction(3000, "expense", "Food"),
        make_transaction(1500, "expense", "Transport"),
        make_transaction(100000, "income", "Salary")
    ]

    result = calculate_category_spending(
        transactions
    )

    assert result["Food"] == 5000
    assert result["Transport"] == 1500
    assert "Salary" not in result


def test_budget_within_limit():
    result = analyse_budget(
        spending_cents=10000,
        budget_cents=40000
    )

    assert result["remaining_cents"] == 30000
    assert result["percentage_used"] == 25.0
    assert result["status"] == "within_budget"


def test_budget_warning():
    result = analyse_budget(
        spending_cents=35000,
        budget_cents=40000
    )

    assert result["percentage_used"] == 87.5
    assert result["status"] == "warning"


def test_budget_limit_reached():
    result = analyse_budget(
        spending_cents=40000,
        budget_cents=40000
    )

    assert result["remaining_cents"] == 0
    assert result["status"] == "limit_reached"


def test_budget_exceeded():
    result = analyse_budget(
        spending_cents=45000,
        budget_cents=40000
    )

    assert result["remaining_cents"] == -5000
    assert result["status"] == "exceeded"


def test_invalid_budget():
    with pytest.raises(ValueError):
        analyse_budget(
            spending_cents=10000,
            budget_cents=0
        )


def test_negative_spending():
    with pytest.raises(ValueError):
        analyse_budget(
            spending_cents=-100,
            budget_cents=40000
        )


def test_monthly_summary():
    transactions = [
        make_transaction(
            100000,
            "income",
            "Salary",
            date(2026, 12, 1)
        ),
        make_transaction(
            20000,
            "expense",
            "Food",
            date(2026, 12, 3)
        ),
        make_transaction(
            10000,
            "expense",
            "Transport",
            date(2026, 12, 5)
        ),
        make_transaction(
            5000,
            "expense",
            "Food",
            date(2026, 11, 20)
        )
    ]

    result = generate_monthly_summary(
        transactions,
        2026,
        12,
        40000
    )

    assert result["transaction_count"] == 3
    assert result["income_cents"] == 100000
    assert result["expenses_cents"] == 30000
    assert result["balance_cents"] == 70000

    assert result["category_spending"]["Food"] == 20000
    assert result["category_spending"]["Transport"] == 10000

    assert result["budget_analysis"]["remaining_cents"] == 10000
    assert result["budget_analysis"]["status"] == "within_budget"
#budget_analysis.py
from collections import defaultdict
from datetime import date
from typing import Iterable


def calculate_total(transactions, transaction_type):
    """
    Calculate the total amount for a particular transaction type.

    Amounts are stored and calculated in cents.
    """

    return sum(
        transaction.amount_cents
        for transaction in transactions
        if transaction.transaction_type == transaction_type
    )


def calculate_balance(transactions):
    """
    Calculate the balance from recorded income and expenses.
    """

    income = calculate_total(transactions, "income")
    expenses = calculate_total(transactions, "expense")

    return income - expenses


def filter_monthly_transactions(transactions, year, month):
    """
    Return transactions recorded within a selected month.
    """

    if month < 1 or month > 12:
        raise ValueError("Month must be between 1 and 12.")

    return [
        transaction
        for transaction in transactions
        if transaction.transaction_date.year == year
        and transaction.transaction_date.month == month
    ]


def calculate_category_spending(transactions):
    """
    Calculate expense totals for each category.
    """

    category_totals = defaultdict(int)

    for transaction in transactions:
        if transaction.transaction_type == "expense":
            category_totals[transaction.category] += (
                transaction.amount_cents
            )

    return dict(sorted(category_totals.items()))


def analyse_budget(spending_cents, budget_cents):
    """
    Compare spending with a budget and return its status.

    Warning threshold: 80% of the budget.
    """

    if budget_cents <= 0:
        raise ValueError("Budget must be greater than zero.")

    if spending_cents < 0:
        raise ValueError("Spending cannot be negative.")

    remaining_cents = budget_cents - spending_cents

    percentage_used = round(
        (spending_cents / budget_cents) * 100,
        2
    )

    if spending_cents > budget_cents:
        status = "exceeded"
    elif spending_cents == budget_cents:
        status = "limit_reached"
    elif spending_cents * 100 >= budget_cents * 80:
        status = "warning"
    else:
        status = "within_budget"

    return {
        "budget_cents": budget_cents,
        "spending_cents": spending_cents,
        "remaining_cents": remaining_cents,
        "percentage_used": percentage_used,
        "status": status
    }


def generate_monthly_summary(
    transactions,
    year,
    month,
    budget_cents
):
    """
    Generate financial analysis for a selected month.
    """

    monthly_transactions = filter_monthly_transactions(
        transactions,
        year,
        month
    )

    income = calculate_total(
        monthly_transactions,
        "income"
    )

    expenses = calculate_total(
        monthly_transactions,
        "expense"
    )

    balance = income - expenses

    category_spending = calculate_category_spending(
        monthly_transactions
    )

    budget_analysis = analyse_budget(
        expenses,
        budget_cents
    )

    return {
        "year": year,
        "month": month,
        "transaction_count": len(monthly_transactions),
        "income_cents": income,
        "expenses_cents": expenses,
        "balance_cents": balance,
        "category_spending": category_spending,
        "budget_analysis": budget_analysis
    }
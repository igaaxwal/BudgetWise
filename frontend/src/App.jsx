
// App.jsx
import { useEffect, useMemo, useState } from "react";
import "./App.css";
import BudgetAnalysis from "./BudgetAnalysis";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const categories = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Salary",
  "Other",
];

function todayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function emptyForm() {
  return {
    description: "",
    amount: "",
    category: "Food",
    transaction_type: "expense",
    transaction_date: todayString(),
  };
}

function formatMoney(cents) {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function formatDate(value) {
  if (!value) return "";

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Request failed (${response.status}). Please try again.`
    );
  }

  if (response.status === 204) return null;

  return response.json();
}

function SummaryCard({ label, value, note, variant }) {
  return (
    <div className={`summary-card ${variant || ""}`}>
      <p className="summary-label">{label}</p>
      <h2>{value}</h2>
      <p className="summary-note">{note}</p>
    </div>
  );
}

function App() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activePage, setActivePage] = useState("dashboard");

  async function loadTransactions() {
    try {
      const data = await apiRequest("/transactions");
      setTransactions(data);
      setError("");
    } catch (err) {
      setError(
        `Could not connect to BudgetWise API. ${err.message}`
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  const summary = useMemo(() => {
    const income = transactions
      .filter((item) => item.transaction_type === "income")
      .reduce((total, item) => total + item.amount_cents, 0);

    const expenses = transactions
      .filter((item) => item.transaction_type === "expense")
      .reduce((total, item) => total + item.amount_cents, 0);

    return {
      income,
      expenses,
      balance: income - expenses,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((item) => {
        const matchesSearch =
          item.description.toLowerCase().includes(search.toLowerCase()) ||
          item.category.toLowerCase().includes(search.toLowerCase());

        const matchesType =
          typeFilter === "all" ||
          item.transaction_type === typeFilter;

        return matchesSearch && matchesType;
      })
      .sort((a, b) => {
        const dateDifference =
          b.transaction_date.localeCompare(a.transaction_date);

        return dateDifference || b.id - a.id;
      });
  }, [transactions, search, typeFilter]);

  const categorySpending = useMemo(() => {
    const totals = {};

    transactions
      .filter((item) => item.transaction_type === "expense")
      .forEach((item) => {
        totals[item.category] =
          (totals[item.category] || 0) + item.amount_cents;
      });

    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [transactions]);

  function handleInput(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm(emptyForm());
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const amountText = form.amount.trim();

    if (!/^\d+(\.\d{1,2})?$/.test(amountText)) {
      setError("Enter an amount with no more than two decimal places.");
      return;
    }

    const amountCents = Math.round(Number(amountText) * 100);

    if (
      !Number.isSafeInteger(amountCents) ||
      amountCents <= 0 ||
      amountCents > 2147483647
    ) {
      setError("Enter a valid amount greater than €0.00.");
      return;
    }

    if (!form.description.trim()) {
      setError("Please enter a transaction description.");
      return;
    }

    const payload = {
      description: form.description.trim(),
      amount_cents: amountCents,
      category: form.category,
      transaction_type: form.transaction_type,
      transaction_date: form.transaction_date,
    };

    setSaving(true);

    try {
      if (editingId !== null) {
        await apiRequest(`/transactions/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Transaction updated successfully.");
      } else {
        await apiRequest("/transactions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Transaction added successfully.");
      }

      resetForm();
      await loadTransactions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(transaction) {
    setEditingId(transaction.id);
    setForm({
      description: transaction.description,
      amount: (transaction.amount_cents / 100).toFixed(2),
      category: transaction.category,
      transaction_type: transaction.transaction_type,
      transaction_date: transaction.transaction_date,
    });

    setActivePage("transactions");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(transaction) {
    const confirmed = window.confirm(
      `Delete "${transaction.description}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/transactions/${transaction.id}`, {
        method: "DELETE",
      });

      if (editingId === transaction.id) resetForm();

      setSuccess("Transaction deleted successfully.");
      await loadTransactions();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">B</div>
          <div>
            <strong>BudgetWise</strong>
            <span>Money made simple</span>
          </div>
        </div>

        <div className="nav-heading">WORKSPACE</div>

        <nav className="nav-menu" aria-label="Main navigation">
          <button
            className={activePage === "dashboard" ? "nav-active" : ""}
            onClick={() => setActivePage("dashboard")}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className={activePage === "transactions" ? "nav-active" : ""}
            onClick={() => setActivePage("transactions")}
          >
            <span>≡</span> Transactions
          </button>
        </nav>

        <div className="sidebar-bottom">
          <span className="status-dot" />
          Local development
          <p>Cloud Application Development</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">PERSONAL FINANCE</p>
            <h1>
              {activePage === "dashboard"
                ? "Your dashboard"
                : "Transactions"}
            </h1>
            <p className="subtitle">
              {activePage === "dashboard"
                ? "A clear view of your money."
                : "Manage your income and expenses."}
            </p>
          </div>

          <div className="topbar-right">
            <span className="demo-label">BudgetWise</span>
            <div className="avatar">BW</div>
          </div>
        </header>

        {error && (
          <div className="message error-message" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="message success-message" role="status">
            {success}
          </div>
        )}

        {activePage === "dashboard" && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="banner-tag">FINANCIAL OVERVIEW</span>
                <h2>Know where your money goes.</h2>
                <p>
                  Track your transactions and keep your finances
                  organised in one place.
                </p>
              </div>

              <button
                className="banner-button"
                onClick={() => setActivePage("transactions")}
              >
                Manage transactions →
              </button>
            </section>

            <section className="summary-grid">
              <SummaryCard
                label="Total income"
                value={formatMoney(summary.income)}
                note="All recorded income"
                variant="income-card"
              />
              <SummaryCard
                label="Total expenses"
                value={formatMoney(summary.expenses)}
                note="All recorded expenses"
                variant="expense-card"
              />
              <SummaryCard
                label="Net balance"
                value={formatMoney(summary.balance)}
                note="Income minus expenses"
                variant="balance-card"
              />
            </section>

            <section className="dashboard-grid">
              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h2>Spending by category</h2>
                    <p>All recorded expenses</p>
                  </div>
                </div>

                {categorySpending.length === 0 ? (
                  <p className="empty-state">
                    Add an expense to see your spending breakdown
                  </p>
                ) : (
                  <div className="category-list">
                    {categorySpending.map(([category, amount]) => {
                      const percentage =
                        summary.expenses > 0
                          ? (amount / summary.expenses) * 100
                          : 0;

                      return (
                        <div className="category-item" key={category}>
                          <div className="category-row">
                            <strong>{category}</strong>
                            <span>{formatMoney(amount)}</span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="category-percentage">
                            {percentage.toFixed(1)}% of expenses
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="panel insights-panel">
                <div className="panel-header">
                  <div>
                    <h2>Quick insights</h2>
                    <p>Based on your recorded transactions</p>
                  </div>
                </div>

                <div className="insight-block">
                  <span>Transactions recorded</span>
                  <strong>{transactions.length}</strong>
                </div>

                <div className="insight-block">
                  <span>Largest expense category</span>
                  <strong>
                    {categorySpending.length > 0
                      ? categorySpending[0][0]
                      : "None yet"}
                  </strong>
                </div>

                <div className="insight-block">
                  <span>Current net balance</span>
                  <strong>{formatMoney(summary.balance)}</strong>
                </div>

                <p className="insight-note">
                  Select a month and enter a spending limit below
                  to analyse your budget.
                </p>
              </div>
            </section>

            <BudgetAnalysis />
          </>
        )}

        <section className="transactions-section">
          <div className="section-title">
            <div>
              <h2>
                {activePage === "dashboard"
                  ? "Recent transactions"
                  : "Manage transactions"}
              </h2>
              <p>
                Transactions are stored in the BudgetWise database.
              </p>
            </div>

            {activePage === "dashboard" && (
              <button
                className="text-button"
                onClick={() => setActivePage("transactions")}
              >
                View all →
              </button>
            )}
          </div>

          {activePage === "transactions" && (
            <div className="panel form-panel">
              <h3>
                {editingId !== null
                  ? "Edit transaction"
                  : "Add a transaction"}
              </h3>

              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <label>
                    Description
                    <input
                      name="description"
                      value={form.description}
                      onChange={handleInput}
                      placeholder="e.g. Grocery shopping"
                      maxLength={200}
                      required
                    />
                  </label>

                  <label>
                    Amount (€)
                    <input
                      name="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.amount}
                      onChange={handleInput}
                      placeholder="0.00"
                      required
                    />
                  </label>

                  <label>
                    Category
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleInput}
                    >
                      {!categories.includes(form.category) && (
                        <option value={form.category}>
                          {form.category}
                        </option>
                      )}
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Type
                    <select
                      name="transaction_type"
                      value={form.transaction_type}
                      onChange={handleInput}
                    >
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </label>

                  <label>
                    Date
                    <input
                      name="transaction_date"
                      type="date"
                      value={form.transaction_date}
                      onChange={handleInput}
                      required
                    />
                  </label>
                </div>

                <div className="form-actions">
                  <button
                    className="primary-button"
                    type="submit"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId !== null
                        ? "Save changes"
                        : "Add transaction"}
                  </button>

                  {editingId !== null && (
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={resetForm}
                    >
                      Cancel edit
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          <div className="panel table-panel">
            <div className="table-toolbar">
              <input
                aria-label="Search transactions"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search transactions..."
              />

              <select
                aria-label="Filter transaction type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option value="all">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expenses</option>
              </select>
            </div>

            {loading ? (
              <p className="empty-state">Loading transactions...</p>
            ) : filteredTransactions.length === 0 ? (
              <p className="empty-state">
                No transactions found.
              </p>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(activePage === "dashboard"
                      ? filteredTransactions.slice(0, 5)
                      : filteredTransactions
                    ).map((transaction) => (
                      <tr key={transaction.id}>
                        <td className="description-cell">
                          {transaction.description}
                        </td>

                        <td>{transaction.category}</td>

                        <td>
                          {formatDate(transaction.transaction_date)}
                        </td>

                        <td>
                          <span
                            className={`type-badge ${transaction.transaction_type}`}
                          >
                            {transaction.transaction_type}
                          </span>
                        </td>

                        <td
                          className={
                            transaction.transaction_type === "income"
                              ? "positive-amount"
                              : "negative-amount"
                          }
                        >
                          {transaction.transaction_type === "income"
                            ? "+"
                            : "-"}
                          {formatMoney(transaction.amount_cents)}
                        </td>

                        <td>
                          <div className="table-actions">
                            <button
                              onClick={() => handleEdit(transaction)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-button"
                              onClick={() => handleDelete(transaction)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <footer className="footer">
          BudgetWise | Cloud Application Development Project
        </footer>
      </main>
    </div>
  );
}

export default App;

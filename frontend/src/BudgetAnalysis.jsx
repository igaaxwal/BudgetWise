// BudgetAnalysis.jsx
import { useEffect, useState } from "react";
import "./BudgetAnalysis.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const formatMoney = (cents) => {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
};

const getCurrentMonth = () => {
  const today = new Date();

  return {
    year: today.getFullYear(),
    month: today.getMonth() + 1,
  };
};

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function BudgetAnalysis() {
  const currentMonth = getCurrentMonth();

  const [year, setYear] = useState(currentMonth.year);
  const [month, setMonth] = useState(currentMonth.month);

  const [budget, setBudget] = useState("400");

  const [analysis, setAnalysis] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadAnalysis = async () => {
    setError("");

    const budgetAmount = Number(budget);

    if (
      !Number.isFinite(budgetAmount) ||
      budgetAmount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(budget.trim()) ||
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      setError("Enter a valid budget greater than €0.00.");
      return;
    }

    const budgetCents = Math.round(budgetAmount * 100);

    setLoading(true);

    try {
      const params = new URLSearchParams({
        year: String(year),
        month: String(month),
        budget_cents: String(budgetCents),
      });

      const response = await fetch(
        `${API_URL}/analysis/monthly?${params}`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve budget analysis.");
      }

      const data = await response.json();

      setAnalysis(data);
    } catch (err) {
      setError(
        err.message || "Could not connect to BudgetWise API."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
  }, [year, month]);

  const budgetData = analysis?.budget_analysis;

  const percentage = budgetData?.percentage_used ?? 0;

  const progressWidth = Math.min(percentage, 100);

  const getStatusClass = () => {
    if (!budgetData) return "";

    if (budgetData.status === "exceeded") {
      return "exceeded";
    }

    if (budgetData.status === "limit_reached") {
      return "exceeded";
    }

    if (budgetData.status === "warning") {
      return "warning";
    }

    return "safe";
  };

  const getStatusText = () => {
    if (!budgetData) return "";

    switch (budgetData.status) {
      case "exceeded":
        return "Budget exceeded";

      case "limit_reached":
        return "Budget limit reached";

      case "warning":
        return "Approaching budget limit";

      default:
        return "Within budget";
    }
  };

  return (
    <section className="budget-analysis">
      <div className="budget-header">
        <div>
          <p className="budget-label">SPENDING ANALYSIS</p>

          <h2>Monthly budget</h2>

          <p className="budget-description">
            Compare your spending with your monthly limit.
          </p>
        </div>
      </div>

      <div className="budget-controls">
        <div className="budget-field">
          <label htmlFor="budget-month">Month</label>

          <select
            id="budget-month"
            value={month}
            onChange={(event) =>
              setMonth(Number(event.target.value))
            }
          >
            {monthNames.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="budget-field">
          <label htmlFor="budget-year">Year</label>

          <input
            id="budget-year"
            type="number"
            min="2000"
            max="2100"
            value={year}
            onChange={(event) =>
              setYear(Number(event.target.value))
            }
          />
        </div>

        <div className="budget-field">
          <label htmlFor="budget-amount">
            Monthly limit (€)
          </label>

          <input
            id="budget-amount"
            type="number"
            min="0.01"
            step="0.01"
            value={budget}
            onChange={(event) =>
              setBudget(event.target.value)
            }
          />
        </div>

        <button
          type="button"
          className="budget-button"
          onClick={loadAnalysis}
          disabled={loading}
        >
          {loading ? "Loading..." : "Analyse budget"}
        </button>
      </div>

      {error && (
        <div className="budget-error" role="alert">
          {error}
        </div>
      )}

      {analysis && budgetData && (
        <>
          <div className="budget-summary">
            <div className="budget-stat">
              <span>Monthly limit</span>

              <strong>
                {formatMoney(budgetData.budget_cents)}
              </strong>
            </div>

            <div className="budget-stat">
              <span>Total spent</span>

              <strong>
                {formatMoney(budgetData.spending_cents)}
              </strong>
            </div>

            <div className="budget-stat">
              <span>Remaining budget</span>

              <strong
                className={
                  budgetData.remaining_cents < 0
                    ? "negative"
                    : "positive"
                }
              >
                {formatMoney(budgetData.remaining_cents)}
              </strong>
            </div>
          </div>

          <div className="budget-progress-section">
            <div className="budget-progress-heading">
              <span>Budget used</span>

              <strong>{percentage.toFixed(1)}%</strong>
            </div>

            <div
              className="budget-progress-track"
              role="progressbar"
              aria-valuenow={percentage}
              aria-valuemin={0}
              aria-valuemax={Math.max(100, percentage)}
              aria-label="Monthly budget used"
            >
              <div
                className={`budget-progress-fill ${getStatusClass()}`}
                style={{ width: `${progressWidth}%` }}
              />
            </div>

            <div
              className={`budget-status ${getStatusClass()}`}
            >
              {getStatusText()}
            </div>
          </div>

          <div className="budget-category-section">
            <h3>Spending by category</h3>

            {Object.keys(analysis.category_spending).length === 0 ? (
              <p className="budget-empty">
                No expenses recorded for this month.
              </p>
            ) : (
              <div className="budget-category-list">
                {Object.entries(
                  analysis.category_spending
                ).map(([category, amount]) => (
                  <div
                    className="budget-category-row"
                    key={category}
                  >
                    <span>{category}</span>

                    <strong>{formatMoney(amount)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="budget-note">
            Based on {analysis.transaction_count} recorded
            transaction(s) for {monthNames[month - 1]} {year}.
            Budget limits are entered for analysis and are not
            saved between visits.
          </p>
        </>
      )}
    </section>
  );
}

export default BudgetAnalysis;
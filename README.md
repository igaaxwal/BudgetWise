# BudgetWise

BudgetWise is a web application that I developed for my Cloud Application Development project at the National College of Ireland.

I developed the application mainly for students and young adults who want to keep track of their income and expenses.
A user can record their transactions, check how much they spend in different categories and compare their monthly expenses against a budget.

## Features

- Add, view, edit and delete income and expense transactions.
- Search for transactions by description or category and filter them by transaction type.
- View total income, total expenses and the remaining balance on the dashboard.
- Check how much money has been spent in each category.
- Select a month, year and spending limit to analyse monthly expenses.
- View budget warnings when spending is close to, has reached or has exceeded the monthly limit.
- Validate transaction amounts and other required fields before saving a record.

The user currently enters a spending limit each time they do a budget analysis.
The application does not save these limits between visits.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | React, JavaScript, CSS, Vite |
| Backend | Python, FastAPI |
| Database | SQLite (local), PostgreSQL (cloud) |
| ORM | SQLAlchemy |
| Data validation | Pydantic |
| Budget analysis | Custom Python module |
| Automated testing | pytest |
| CI | GitHub Actions |
| Cloud hosting | Render |
| Version control | Git and GitHub |

## Project Structure

```text
BudgetWise/
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── backend/
│   ├── tests/
│   │   ├── test_api.py
│   │   └── test_budget_analysis.py
│   ├── budget_analysis.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── requirements.txt
│   └── schemas.py
│
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   │
│   ├── src/
│   │   ├── assets/
│   │   │   ├── hero.png
│   │   │   ├── react.svg
│   │   │   └── vite.svg
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── BudgetAnalysis.css
│   │   ├── BudgetAnalysis.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Running the Application Locally

### 1. Clone the repository

```bash
git clone https://github.com/igaaxwal/BudgetWise.git
cd BudgetWise
```

### 2. Start the backend

Open the backend directory and create a Python virtual environment.

```bash
cd backend
python -m venv .venv
```

To activate the virtual environment on Windows PowerShell, run:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the required Python packages.

```bash
python -m pip install -r requirements.txt
```

Start the FastAPI server:

```bash
python -m uvicorn main:app --reload
```

The API can be accessed at:

http://127.0.0.1:8000

The API documentation is available at

http://127.0.0.1:8000/docs

The application uses SQLite when running locally unless a PostgreSQL connection has been configured through the database environment settings.

### 3. Start the frontend

Keep the backend running and open a second terminal. From the project directory, run the following commands:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in a browser to access the application.

The frontend uses the `VITE_API_URL` environment variable to determine where to send API requests. If this variable has not been set, requests are sent to `http://127.0.0.1:8000`.

## Budget Analysis Library

I developed a separate Python module called `budget_analysis.py` to handle the financial calculations. I kept these calculations separate from the API routes so they could be used and tested independently.

The module is used to:

- Calculate total income, expenses and the remaining balance.
- Filter transaction records by month.
- Calculate how much has been spent in each category.
- Compare monthly expenses against a spending limit.
- Determine the budget warning status.
- Generate monthly financial summaries.

I used an 80% threshold to identify when a user is approaching their budget limit.
The calculation also distinguishes between spending within the budget, reaching the limit and exceeding it.

When a user carries out a monthly budget analysis, the `GET /analysis/monthly` endpoint uses the module to calculate the results returned to the React dashboard.

## Automated Testing

I used pytest to test the backend API and the budget analysis module.
The tests cover the transaction operations, invalid input, financial calculations and different budget warning scenarios.

To run the tests, open a terminal in the main BudgetWise project directory and run:

```bash
cd backend
python -m pytest -v
```

At the time of writing, all 25 automated tests passed. This includes 12 API tests and 13 tests for the budget analysis module.

## CI/CD and Deployment

I used GitHub Actions to set up continuous integration for the project.
The workflow is stored in `.github/workflows/ci.yml` and runs when changes are pushed to the `main` branch or when a pull request is opened against it.

The workflow contains two jobs. The first installs the Python dependencies and runs the backend tests using pytest.
The second installs the front-end dependencies and checks whether the Vite production build completes successfully.

I deployed the application using Render. The front-end is hosted as a static site,
and the FastAPI backend runs as a separate Python web service.
I used PostgreSQL to store transaction records in the deployed version of the application.

The deployed frontend is configured to send requests to the deployed FastAPI backend.


## Live Application

**Frontend:**  
https://budgetwise-frontend-y0pj.onrender.com

**Backend API:**  
https://budgetwise-api-ev2g.onrender.com

**API Documentation:**  
https://budgetwise-api-ev2g.onrender.com/docs

**GitHub Repository:**  
https://github.com/igaaxwal/BudgetWise

I used Render's free hosting services for this project.
If the backend has not been accessed for some time, the first request may take longer to complete.

## Project Information

**Student name:** Iga Walczynska 
**Module:** Cloud Application Development  
**College:** National College of Ireland  
**Academic Year:** 2026/2027
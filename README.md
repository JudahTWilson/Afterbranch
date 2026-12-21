# Afterbranch

Afterbranch is a full-stack business decision simulation platform that helps users evaluate the operational and financial consequences of business decisions before implementing them.

The application models relationships between employees, equipment, suppliers, customer demand, and operating expenses to identify production bottlenecks, evaluate risk, and compare potential outcomes.

## Overview

Afterbranch is designed to answer practical business questions such as:

- How would hiring additional employees affect profitability?
- What happens if a supplier reduces its production capacity?
- Would purchasing additional equipment increase revenue?
- How much can operating expenses increase before the business becomes unprofitable?
- Which operational decisions introduce the greatest financial risk?

Users can adjust business parameters, compare scenarios, and evaluate potential outcomes through an interactive dashboard.

## Features

- Business profile creation and management
- Operational and financial simulation
- Production bottleneck identification
- Business dependency visualization
- Scenario comparison
- Monte Carlo risk analysis
- Break-even analysis
- Workforce optimization
- Sensitivity analysis
- Operational stress testing
- Persistent simulation history
- Interactive data visualization

## Technology Stack

| Category | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Data Visualization | Recharts, React Flow |
| Containerization | Docker, Docker Compose |
| Testing | Pytest |
| Version Control | Git, GitHub |

## Example Simulation

Consider a fictional manufacturing business with the following operating conditions.

| Business Parameter | Value |
| --- | ---: |
| Employees | 10 |
| Monthly Demand | 1,200 units |
| Production per Employee | 110 units |
| Equipment Capacity | 1,500 units |
| Supplier Capacity | 1,400 units |
| Selling Price | $85 |
| Material Cost per Unit | $30 |
| Monthly Salary per Employee | $3,500 |
| Fixed Monthly Expenses | $13,500 |

The simulation engine evaluates how different decisions affect business performance.

### Simulation Results

| Scenario | Production | Monthly Profit | Profit Change |
| --- | ---: | ---: | ---: |
| Current Operations | 1,100 | $12,000 | $0 |
| Hire One Employee | 1,200 | $14,000 | +$2,000 |
| Hire Two Employees | 1,200 | $10,500 | -$1,500 |
| Supplier Disruption | 800 | -$4,500 | -$16,500 |
| Demand Surge | 1,100 | $12,000 | $0 |

### Interpretation

Hiring one additional employee increases production enough to satisfy existing customer demand, increasing monthly profit by $2,000.

Hiring a second employee introduces additional payroll expenses without increasing sales because customer demand has already been satisfied.

A supplier disruption reduces available production capacity, resulting in a monthly operating loss.

These results demonstrate how changes to individual business resources can affect overall financial performance.

## System Architecture

The application consists of four primary components.

### Frontend

An interactive dashboard built with React and TypeScript that allows users to manage business profiles, modify operating parameters, visualize dependencies, and compare simulation results.

### Backend API

A FastAPI application responsible for request validation, business management, simulation execution, risk analysis, and communication with the database.

### Simulation Engine

A Python-based simulation engine responsible for calculating:

- Production capacity
- Revenue
- Operating expenses
- Monthly profit
- Profit margins
- Unfulfilled demand
- Production bottlenecks
- Operational risk
- Failure thresholds

### Database

PostgreSQL provides persistent storage for business profiles and simulation history. SQLAlchemy manages database interactions, while Alembic handles schema migrations.

## Risk Analysis

Afterbranch incorporates Monte Carlo simulations to evaluate uncertainty across business operations.

The risk analysis engine performs 10,000 simulations by default, introducing variations in:

- Customer demand
- Supplier capacity
- Material costs

The resulting analysis provides:

- Expected monthly profit
- Median monthly profit
- Probability of financial loss
- Fifth-percentile profit
- Ninety-fifth-percentile profit
- Expected production

The current model uses illustrative statistical assumptions. Simulation results depend on the accuracy of the supplied business parameters and modeling assumptions.

## Getting Started

### Prerequisites

- Python 3.13
- Node.js 24
- npm
- Docker Desktop with Docker Compose
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/JudahTWilson/Afterbranch.git
cd Afterbranch
```

### 2. Create a Virtual Environment

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS or Linux:

```bash
source .venv/bin/activate
```

### 3. Install Backend Dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

```dotenv
POSTGRES_PASSWORD=YOUR_LOCAL_PASSWORD
DATABASE_URL=postgresql+psycopg://afterbranch:YOUR_LOCAL_PASSWORD@127.0.0.1:5432/afterbranch
```

Replace both password placeholders with the same unique, URL-safe local database password.

Do not commit the `.env` file to version control.

### 5. Start PostgreSQL

```bash
docker compose up -d --wait
```

### 6. Apply Database Migrations

```bash
python -m alembic upgrade head
```

### 7. Start the Backend

```bash
python -m uvicorn api:app --reload
```

Backend:

http://127.0.0.1:8000

Interactive API documentation:

http://127.0.0.1:8000/docs

### 8. Start the Frontend

Open a second terminal in the repository root.

```bash
cd frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

Frontend:

http://localhost:5173

## Command-Line Simulation

The core simulation engine can also be run independently without starting the frontend, API, or database.

```bash
python main.py
```

This executes the predefined business scenarios and displays their operational and financial results in the terminal.

## Testing

The project includes 56 automated tests covering:

- Business simulation calculations
- API functionality
- Input validation
- Risk analysis
- Stress testing
- Database repository operations

Run the test suite from the root directory with the virtual environment activated and environment variables configured.

```bash
python -m pytest -q
```

Database repository tests use an in-memory SQLite database.

To verify the frontend production build:

```bash
cd frontend
npm run build
```

## Project Structure

| File or Directory | Purpose |
| --- | --- |
| `api.py` | FastAPI application and simulation endpoints |
| `business.py` | Business data model |
| `simulation.py` | Core operational and financial calculations |
| `risk.py` | Monte Carlo simulations and risk analysis |
| `stress.py` | Stress testing and sensitivity analysis |
| `database.py` | Database connection and session management |
| `models.py` | SQLAlchemy database models |
| `repository.py` | Database operations |
| `persistence_api.py` | Business management and history endpoints |
| `main.py` | Command-line simulation |
| `frontend/` | React and TypeScript dashboard |
| `migrations/` | Alembic database migrations |
| `docker-compose.yml` | PostgreSQL container configuration |
| `requirements.txt` | Python dependencies |

## Development Status

Afterbranch is an ongoing independent software development project.

Current development includes a functional simulation engine, interactive dashboard, REST API, persistent database storage, and automated testing.

### Planned Improvements

- User authentication and authorization
- Expanded business dependency modeling
- Custom scenario creation
- Historical performance comparisons
- Exportable simulation reports
- Continuous integration and deployment
- Cloud deployment

## Limitations

Afterbranch is currently designed for local development and educational use. The application uses simplified financial and operational models and does not currently enforce user authentication.

Simulation results are illustrative and should not be used as a substitute for professional financial or business advice.

## Author

**Judah Wilson**

Computer Science — Cybersecurity Concentration  
Liberty University

- [GitHub](https://github.com/JudahTWilson)
- [LinkedIn](https://www.linkedin.com/in/judahtwilson)

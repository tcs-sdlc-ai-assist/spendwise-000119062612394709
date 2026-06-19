# SpendWise — Personal Finance & Budgeting App

## Overview

SpendWise helps individuals track spending, set budgets, and visualize financial trends. Built with FastAPI (Python) backend and React (Vite) frontend.

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy, PostgreSQL, JWT Auth
- **Frontend**: React 18, Vite, Tailwind CSS, React Query, Recharts
- **Infrastructure**: Docker Compose, Nginx

## Quick Start

### With Docker Compose

```bash
docker-compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Local Development

**Backend:**

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

## Features

- Manual transaction entry & CSV import with deduplication
- Categories & auto-categorization rules
- Monthly budgets with progress tracking
- Dashboard with spend-by-category & month-over-month trends
- Savings goals with progress
- Recurring transaction detection
- Multi-account & multi-currency support
- Budget alerts (approaching/over)
- Export reports (CSV/PDF)

## API Documentation

See [API Contract](contract/API_CONTRACT.md) or visit http://localhost:8000/docs

## License

MIT

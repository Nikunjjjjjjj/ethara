# Ethara - Inventory & Order Management System

A full-stack inventory and order management system built with FastAPI, React, PostgreSQL, and Docker.

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy, Alembic
- **Frontend:** React (Vite), Axios, React Router
- **Database:** PostgreSQL
- **Containerization:** Docker, Docker Compose

## Features

- Product management (CRUD)
- Customer management (create, list, delete)
- Order management with automatic stock deduction and total calculation
- Dashboard with summary stats and low-stock alerts
- Responsive UI for desktop and mobile

## Quick Start (Docker)

```bash
# Clone and start all services
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Local Development

### Prerequisites

- Python 3.12+
- Node.js 20+
- PostgreSQL with database `ethara` created

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend dev server: http://localhost:5173

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_USERNAME` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | - |
| `DB_NAME` | Database name | `ethara` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `LOW_STOCK_THRESHOLD` | Low stock alert threshold | `5` |
| `CORS_ORIGINS` | Allowed CORS origins (comma-separated) | - |
| `VITE_API_URL` | Backend API URL for frontend | `http://localhost:8000/api` |

## API Endpoints

| Resource | Endpoints |
|----------|-----------|
| Products | `POST/GET/PUT/DELETE /api/products` |
| Customers | `POST/GET/DELETE /api/customers` |
| Orders | `POST/GET/DELETE /api/orders` |
| Dashboard | `GET /api/dashboard` |
| Health | `GET /health` |

## Deployment

### Backend (Render)

1. Push backend Docker image to Docker Hub
2. Create Render Web Service from Docker image
3. Create Render PostgreSQL instance
4. Set environment variables: `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `DB_HOST`, `DB_PORT`, `CORS_ORIGINS`

### Frontend (Vercel)

1. Import GitHub repo, set root to `frontend/`
2. Set `VITE_API_URL` to your Render backend URL + `/api`
3. Deploy

## Business Rules

- Product SKU must be unique
- Customer email must be unique
- Product quantity cannot be negative
- Orders rejected if insufficient inventory
- Order creation automatically reduces stock
- Order total calculated server-side
- Cancelling an order restores stock

## License

MIT

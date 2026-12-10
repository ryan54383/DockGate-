# DockGate — Warehouse Loading-Bay & Gate-Pass Management System

## Architecture
- `server/`: Node.js + Express + MongoDB/Mongoose REST API
- `client/`: React + Vite + Tailwind CSS frontend (scaffolded)

## Getting Started

### 1. Backend Setup
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

### 2. Run Backend Tests
```bash
cd server
npm test
```

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```

## Demo Accounts (Seeded)
Password for all seeded accounts: `DockGate123!`

| Role | Email | Scope |
| --- | --- | --- |
| `supervisor` | `supervisor@dockgate.local` | `WH-NORTH-01` |
| `guard` | `guard@dockgate.local` | `WH-NORTH-01` |
| `supplier` | `supplier1@acme-logistics.local` | Acme Logistics Ltd. |
| `supplier` | `supplier2@veridian-freight.local` | Veridian Freight Co. |

## API Endpoints Overview
- `GET /api/health` — Service health check
- `POST /api/auth/login`, `POST /api/auth/register` (supplier only), `GET /api/auth/me`
- `GET /api/warehouses`, `PATCH /api/warehouses/operating-hours` (supervisor)
- `GET /api/slots?warehouseId=...&date=YYYY-MM-DD` (role-isolated slot availability)
- `GET /api/bookings`, `POST /api/bookings` (supplier), `POST /api/bookings/:id/approve|reject|no-show` (supervisor)
- `GET /api/bays`, `POST /api/bays`, `PATCH /api/bays/:id` (supervisor)
- `GET /api/guard/queue`, `POST /api/guard/bookings/:id/check-in|check-out` (guard, today-only strict projection)
- `GET /api/events` (supervisor, read-only append-only `gate_events` audit log)

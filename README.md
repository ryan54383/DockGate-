<div align="center">

# DockGate

### Warehouse loading-bay scheduling, live road tracking & 4-digit gate-pass platform

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=16161d)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel-16161D?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=16161d)](https://render.com/)

**No paper gate registers. No double-booked bays. Strict role isolation from booking to checkout.**

[Overview](#overview) · [Features](#features-by-role) · [Architecture](#system-architecture) · [Workflow](#end-to-end-dispatch--gate-flow) · [Data Model](#mongodb-data-model) · [API](#rest-api-reference) · [Setup](#local-development-setup) · [Deploy](#cloud-deployment)

</div>

<!--
TODO before publishing:
  1. Add a live demo link here, e.g. **[Live demo →](https://your-app.vercel.app)**
  2. Add 2–3 screenshots or a short GIF (Supplier booking, Guard check-in, Supervisor board) under /docs and embed them here.
  3. Add a LICENSE file and a License section at the bottom.
-->

---

## Overview

Warehouses that run on phone calls and paper gatebooks end up with gate congestion, detention fines, accidental double-bookings, and commercial data (POs, challans) visible to security booths.

**DockGate** replaces that with three strictly separated workspaces on top of one live MongoDB schedule, plus a **zero-login Driver Pass** link for truck drivers.

- **Suppliers** book a bay in three steps and get a 4-digit PIN.
- **Guards** verify the PIN at the gate and check trucks in and out, without ever seeing PO or commercial data.
- **Supervisors** see the whole yard live, manage bays, and review analytics and the audit log.
- **Drivers** open a link on any phone. No account, no app.

---

## Features by role

| Role | What they do | Built-in guardrails |
| :--- | :--- | :--- |
| **Supplier / Carrier** | 3-step booking (Select Truck → Pick Time → Confirm), saved-fleet CRUD, live road tracking, delivery history with CSV export | Each truck rotates between 2 drivers (marked `On Trip` until checkout); anti-hoarding quota of max 2 bookings/hour and 8/day |
| **Gate Security Guard** | 4-digit PIN or plate verification, one-tap check-in/check-out, walk-in entry, bay status, late/overstay alerts, shift report | **Database-level privacy projection**: POs, challans and supplier commercial details never leave MongoDB |
| **Dock Supervisor** | Live schedule board, inline bay open/closed and custom bay hours, capacity by truck type, 4 analytics charts, 7-column gate log with CSV export | Closing a bay **auto-reassigns** upcoming trucks to open, matching bays and logs every move |
| **Truck Driver** | Opens `/pass/:token` on a mobile browser to see the PIN, assigned bay, Google Maps navigation and optional one-tap GPS sharing | **No login, no install** |

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["Client (Vercel)"]
    UI["React 18 + Vite + Tailwind<br/>Supplier · Guard · Supervisor · Driver Pass"]
    Map["Leaflet + OpenStreetMap<br/>+ OSRM road routing"]
    Charts["Recharts analytics<br/>+ React Bits motion"]
  end

  subgraph Proxy["Edge rewrite"]
    V["vercel.json<br/>/api/* → Render"]
  end

  subgraph API["Backend API (Render · Node.js + Express)"]
    MW["Helmet · CORS · Rate limit<br/>JWT / Google OAuth · RBAC · Zod"]
    SVC["Services<br/>bookingService · keystoneBootstrap"]
  end

  subgraph DB["Database"]
    Atlas[("MongoDB Atlas<br/>6 collections + partial unique indexes")]
  end

  UI --> V --> MW --> SVC --> Atlas
  UI --> Map
  UI --> Charts
```

---

## End-to-End Dispatch & Gate Flow

```mermaid
sequenceDiagram
  autonumber
  actor Supplier
  participant API as Express API + MongoDB
  actor Guard as Gate Guard
  actor Supervisor

  Supplier->>API: POST /api/bookings (truck + 1-hr slot)
  API->>API: Atomic bay lock, generate 4-digit PIN & driver token
  API-->>Supplier: Confirmed bay + PIN + live OSRM road route
  API-->>Guard: Vehicle appears in today's gate queue (PO stripped)
  API-->>Supervisor: Live yard map + schedule board updated

  Guard->>API: POST /api/guard/bookings/:id/check-in (verify PIN)
  API->>API: Status → CHECKED_IN, log GateEvent, snap pin to dock
  API-->>Supervisor: Bay flips to "Occupied"

  Guard->>API: POST /api/guard/bookings/:id/check-out
  API->>API: Status → COMPLETED, compute dwell time, release driver
  API-->>Supplier: Driver back to "Ready", booking added to history
  API-->>Supervisor: Analytics and gate log updated
```

---

## MongoDB Data Model

```mermaid
erDiagram
  WAREHOUSE ||--o{ BAY : contains
  WAREHOUSE ||--o{ USER : employs
  WAREHOUSE ||--o{ BOOKING : schedules
  USER ||--o{ TRUCK : owns
  USER ||--o{ BOOKING : books
  BAY ||--o{ BOOKING : assigned_to
  BOOKING ||--o{ GATE_EVENT : audits

  USER {
    ObjectId _id
    string email UK
    string role
    string staffId UK
    string gstin
    boolean fleetVerified
  }
  WAREHOUSE {
    ObjectId _id
    string code UK
    string name
    object location
    object operatingHours
  }
  BAY {
    ObjectId _id
    string bayCode
    string dockType
    string status
    object operatingHours
    number maxWeightKg
  }
  TRUCK {
    ObjectId _id
    string plateNumber
    string truckType
  }
  BOOKING {
    ObjectId _id
    date slotStart
    string status
    string gatePassCode
    string driverToken
    string plateNumber
    object tracking
  }
  GATE_EVENT {
    ObjectId _id
    string fromStatus
    string toStatus
    string actorRole
    string note
    date createdAt
  }
```

### Integrity & session guarantees

- **No double-booking:** a partial unique compound index on `(bayId, slotStart)` across active bookings prevents collisions even under concurrent requests.
- **Unique staff credentials:** a partial unique index on `User.staffId` means each Supervisor (`SUP01–SUP02`) and Guard (`GRD01–GRD20`) ID can be claimed by only one account.
- **Per-tab sessions:** JWTs live in `sessionStorage`, so Supplier, Guard and Supervisor dashboards can run side by side in separate tabs, and each session ends when its tab closes.

---

## Tech Stack

| Category | Tools & libraries |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Lucide React, Recharts, Leaflet, OSRM, Motion / React Bits, `@react-oauth/google` |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, Zod, `jsonwebtoken`, `bcryptjs`, `google-auth-library`, Helmet, CORS, Morgan |
| **Database** | MongoDB Atlas + Mongoose |
| **Hosting** | Vercel (frontend + `/api/*` rewrite) · Render (API) · MongoDB Atlas |

<details>
<summary><strong>Project structure</strong></summary>

```text
DockGate/
├── client/                          # React + Vite frontend
│   ├── public/                      # favicon + warehouse & truck photography
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppShellLayout.jsx            # Sidebar, mobile drawer, account shell
│   │   │   ├── WarehouseMap.jsx              # Leaflet + OSRM road map & live pins
│   │   │   ├── SupervisorAnalyticsCharts.jsx # 4 Recharts analytics charts
│   │   │   ├── BrandMark.jsx                 # Warehouse SVG logo
│   │   │   └── reactbits/                    # ClickSpark, BlurText, CountUp, SpotlightCard, Magnet, GlareHover
│   │   ├── context/AuthContext.jsx           # Auth state, Google OAuth, profile & password actions
│   │   ├── lib/api.js                        # sessionStorage JWT client + cold-start retry logic
│   │   └── pages/
│   │       ├── LandingPage.jsx               # Landing page + rotating photo wheel
│   │       ├── LoginPage.jsx                 # Sign in, register, one-step Google role onboarding
│   │       ├── SupplierDashboard.jsx         # 5 pages: Book, Appointments, Tracking, Fleet, History
│   │       ├── GuardDashboard.jsx            # 7 PO-free gate security pages
│   │       ├── SupervisorDashboard.jsx       # 7 pages: Schedule, Bays, Queue, Map, Carriers, Analytics, Gate Log
│   │       ├── SettingsPage.jsx              # Role-aware profile + password change
│   │       └── DriverPassPage.jsx            # Public zero-login Driver Pass & GPS sharing
│   └── vercel.json                           # SPA fallback + /api/* proxy to Render
│
└── server/                          # Node.js + Express backend
    ├── src/
    │   ├── config/                  # db.js, env.js
    │   ├── constants/               # roles.js, bookingStates.js (strict state machine)
    │   ├── middleware/              # auth.js, rateLimit.js, errorHandler.js
    │   ├── models/                  # User, Warehouse, Bay, Truck, Booking, GateEvent
    │   ├── routes/                  # 10 modular REST routers
    │   ├── services/                # bookingService.js, keystoneBootstrap.js
    │   ├── app.js                   # Middleware & route mounting
    │   └── index.js                 # Startup bootstrap & HTTP listener
    └── tests/                       # Node unit tests (node --test)
```

</details>

---

## REST API Reference

33 endpoints across 8 modules.

| Module | Endpoints | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public |
| **Auth & Profile** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/google` · `POST /api/auth/complete-google` · `GET /api/auth/me` · `PATCH /api/auth/profile` · `POST /api/auth/change-password` | Public / Auth |
| **Warehouses** | `GET /api/warehouses` · `POST /api/warehouses` · `PATCH /api/warehouses/operating-hours` | Auth / Supervisor |
| **Bays & Slots** | `GET /api/bays` · `POST /api/bays` · `PATCH /api/bays/:id` · `GET /api/slots` | Supervisor / Auth |
| **Bookings** | `GET /api/bookings` · `POST /api/bookings` · `PATCH /api/bookings/:id/reschedule` · `PATCH /api/bookings/:id/vehicle` · `POST /api/bookings/:id/cancel` · `POST /api/bookings/batch-approve` | Supplier / Supervisor |
| **Gate Guard** | `GET /api/guard/queue` · `GET /api/guard/bays` · `POST /api/guard/walk-in` · `POST /api/guard/bookings/:id/check-in` · `POST /api/guard/bookings/:id/check-out` | Guard |
| **Fleet & Audit** | `GET / POST / DELETE /api/trucks` · `GET /api/events` | Supplier / Supervisor |
| **Live Tracking** | `GET /api/tracking/inbound` · `GET /api/driver-pass/:token` · `POST /api/driver-pass/:token/location` | Auth / Public token |

---

## Local Development Setup

**Prerequisites:** Node.js 18+, npm, a MongoDB Atlas cluster (or local MongoDB), and a Google OAuth 2.0 Client ID.

### 1. Clone & install

```bash
git clone https://github.com/ryan54383/DockGate-.git
cd DockGate-
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables

**`server/.env`**

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/dockgate
JWT_SECRET=your-strong-random-secret
CLIENT_ORIGIN=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

**`client/.env`**

```env
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

| Variable | Where | Purpose |
| :--- | :--- | :--- |
| `PORT` | server | API port (default `5000`) |
| `MONGODB_URI` | server | MongoDB connection string |
| `JWT_SECRET` | server | Signing key for auth tokens; use a long random value |
| `CLIENT_ORIGIN` | server | Allowed CORS origin (the frontend URL) |
| `GOOGLE_CLIENT_ID` | server | Verifies Google sign-in tokens |
| `VITE_GOOGLE_CLIENT_ID` | client | Same Client ID, used by the Google button |

Never commit `.env` files.

### 3. Run

```bash
# Terminal 1: Express API (auto-creates the Keystone Cargo Hub warehouse and 8 bays on first boot)
npm --prefix server run dev

# Terminal 2: Vite dev server
npm --prefix client run dev
```

Open <http://localhost:5173>.

### 4. Test & build

```bash
npm test        # backend state-machine and IST slot unit tests
npm run build   # production client bundle (client/dist)
```

---

## Cloud Deployment

| Service | Root directory | Build / start | Required env vars |
| :--- | :--- | :--- | :--- |
| **Render (API)** | `server` | `npm install` / `npm start` | `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `CLIENT_ORIGIN` |
| **Vercel (Web)** | `client` | `npm run build` (output `dist`) | `VITE_GOOGLE_CLIENT_ID` |
| **MongoDB Atlas** | Cloud cluster | Network Access (see note below) | Connected via `MONGODB_URI` |
| **Google Cloud** | OAuth 2.0 Client | Add the live Vercel URL to Authorized JavaScript origins and redirect URIs | Same Client ID on Vercel and Render |

> **Security note:** `0.0.0.0/0` in Atlas Network Access is convenient for demos because Render's outbound IPs can change, but it exposes the cluster to the whole internet (still protected by credentials). For production, restrict access to known IPs or use a private connection, and use a strong, unique database password.

### Troubleshooting

| Symptom | Likely cause |
| :--- | :--- |
| First request is slow or times out | Free-tier hosts such as Render spin down when idle; the client retries on cold start, so wait a moment |
| CORS errors in the browser | `CLIENT_ORIGIN` on the API does not exactly match the frontend URL (scheme, host, no trailing slash) |
| Google sign-in fails with `origin_mismatch` | The frontend URL is missing from Authorized JavaScript origins in Google Cloud |
| API cannot connect to the database | Wrong `MONGODB_URI`, or the host's IP is not allowed in Atlas Network Access |

---

<div align="center">

Built with React, Node.js & MongoDB · **DockGate (2026)**

</div>

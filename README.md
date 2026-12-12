<div align="center">

# DockGate

### Warehouse Loading-Bay Scheduling, Live Road Tracking & 4-Digit Gate-Pass Platform

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=16161d)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel-16161D?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=16161d)](https://render.com/)

**Zero paper gate registers. Zero double-booked bays. Strict role isolation from booking to checkout.**

[Architecture](#system-architecture) · [Workflow](#end-to-end-dispatch--gate-flow) · [Database Schema](#mongodb-data-model) · [API Reference](#rest-api-reference) · [Local Setup](#local-development-setup)

</div>

---

## Why DockGate?

Traditional warehouses rely on phone calls and paper gatebooks—causing hours of gate congestion, detention fines, accidental double-bookings, and commercial PO data leaking to security booths.

**DockGate** unifies warehouse dock operations into **three strictly decoupled workspaces** backed by a single live MongoDB schedule, plus **zero-login Driver Pass** links for truck drivers.

| Role | What They Do | Built-In Guardrails |
| :--- | :--- | :--- |
| **Supplier / Carrier** | 3-step truck booking (Select Truck → Pick Time → Confirm), Saved Fleet CRUD, Live Road Tracking, Delivery History + CSV export | Each truck auto-rotates 2 drivers (`On Trip` until checkout); max 2/hr & 8/day anti-hoarding quota |
| **Gate Security Guard** | Instant 4-digit PIN / plate verification, 1-tap Check-In & Check-Out, Walk-In Entry, Bay Status, Late/Overstay alerts, Shift Report | **Database-level privacy projection**: POs, challans & supplier commercial details never leave MongoDB |
| **Dock Supervisor** | Live Schedule Board, inline Bay Open/Closed + custom bay hours, Capacity by Truck Type, 4 Recharts Analytics graphs, 7-column Gate Log + CSV | Closing a bay **automatically reassigns** upcoming trucks to open matching bays and logs every move |
| **Truck Driver** | Opens `/pass/:token` on any mobile browser—sees 4-digit PIN, assigned bay, Google Maps navigation & optional 1-tap GPS | **Zero login / zero app install** required |

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["Client Layer (Vercel)"]
    UI["React 18 + Vite + Tailwind\nSupplier · Guard · Supervisor · Driver Pass"]
    Map["Leaflet + OpenStreetMap\n+ OSRM Road Routing"]
    Charts["Recharts Analytics\n+ React Bits Motion"]
  end

  subgraph Proxy["Edge Rewrite"]
    V["vercel.json\n/api/* -> Render"]
  end

  subgraph API["Backend API (Render · Node.js + Express)"]
    MW["Helmet · CORS · Rate Limit\nJWT / Google OAuth · RBAC · Zod"]
    SVC["Services Layer\nbookingService · keystoneBootstrap"]
  end

  subgraph DB["Cloud Database"]
    Atlas[("MongoDB Atlas\n6 Collections + Partial Unique Indexes")]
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

  Supplier->>API: POST /api/bookings (Truck + 1-hr Slot)
  API->>API: Atomic bay lock + generate 4-digit PIN & Driver Token
  API-->>Supplier: Confirmed Bay + 4-digit PIN + Live OSRM Road Route
  API-->>Guard: Vehicle appears in Today's Gate Queue (PO stripped)
  API-->>Supervisor: Live Yard Map + Schedule Board updated

  Guard->>API: POST /api/guard/bookings/:id/check-in (Verify PIN)
  API->>API: Status -> CHECKED_IN + log GateEvent + snap pin to dock
  API-->>Supervisor: Bay flips to "Occupied" + green dock marker

  Guard->>API: POST /api/guard/bookings/:id/check-out
  API->>API: Status -> COMPLETED + compute dwell time + release driver
  API-->>Supplier: Driver returns to "Ready" + added to Delivery History
  API-->>Supervisor: Analytics graphs & Gate Log updated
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

### Database Integrity Guarantees
- **No Double-Booking**: Partial unique compound index on `(bayId, slotStart)` for all active bookings prevents collisions even under concurrent requests.
- **Unique Staff Credentials**: Partial unique index on `User.staffId` ensures each Supervisor (`SUP01–SUP02`) and Guard (`GRD01–GRD20`) ID can only be claimed by one Google/registered account.
- **Per-Tab Multi-User Sessions**: JWT tokens are stored in `sessionStorage`, allowing Supplier, Guard, and Supervisor dashboards to run side-by-side in separate tabs on the same browser and auto-logging out on tab/browser close.

---

## Tech Stack

| Category | Tools & Libraries |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Lucide React, Recharts, Leaflet, OSRM, Motion / React Bits, `@react-oauth/google` |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, Zod, `jsonwebtoken`, `bcryptjs`, `google-auth-library`, Helmet, CORS, Morgan |
| **Database** | MongoDB Atlas + Mongoose ODM |
| **Hosting** | Vercel (Frontend + `/api/*` rewrite) · Render (Express API) · MongoDB Atlas |

---

<details>
<summary><strong>Project Structure (Click to expand)</strong></summary>

```text
DockGate/
├── client/                         # React + Vite frontend
│   ├── public/                     # favicon.svg + warehouse & truck photography
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppShellLayout.jsx           # Frosted sidebar, mobile drawer & account shell
│   │   │   ├── WarehouseMap.jsx             # Leaflet + OSRM driving road map & live pins
│   │   │   ├── SupervisorAnalyticsCharts.jsx # 4 Recharts interactive analytics charts
│   │   │   ├── BrandMark.jsx                # Custom warehouse SVG logo
│   │   │   └── reactbits/                   # ClickSpark, BlurText, CountUp, SpotlightCard, Magnet, GlareHover
│   │   ├── context/AuthContext.jsx          # Auth state, Google OAuth, profile & password actions
│   │   ├── lib/api.js                       # sessionStorage JWT client + cold-start retry logic
│   │   └── pages/
│   │       ├── LandingPage.jsx              # Editorial landing page + rotating photo wheel
│   │       ├── LoginPage.jsx                # Sign In, Register & 1-step Google role onboarding
│   │       ├── SupplierDashboard.jsx        # 5 workspace pages (Book, Appointments, Tracking, Fleet, History)
│   │       ├── GuardDashboard.jsx           # 7 PO-free gate security pages
│   │       ├── SupervisorDashboard.jsx      # 7 command board pages (Schedule, Bays, Queue, Map, Carriers, Analytics, Gate Log)
│   │       ├── SettingsPage.jsx             # Role-aware Account & Profile + Password Change
│   │       └── DriverPassPage.jsx           # Public zero-login Driver Pass & GPS sharing
│   └── vercel.json                          # SPA fallback + /api/* proxy to Render
│
└── server/                         # Node.js + Express backend
    ├── src/
    │   ├── config/                 # db.js, env.js
    │   ├── constants/              # roles.js, bookingStates.js (strict state machine)
    │   ├── middleware/             # auth.js, rateLimit.js, errorHandler.js
    │   ├── models/                 # User, Warehouse, Bay, Truck, Booking, GateEvent
    │   ├── routes/                 # 10 modular REST routers
    │   ├── services/               # bookingService.js, keystoneBootstrap.js
    │   ├── app.js                  # Express middleware & route mounting
    │   └── index.js                # Startup bootstrap & HTTP listener
    └── tests/                      # Automated Node unit tests (node --test)
```

</details>

<details>
<summary><strong>REST API Reference — 31 Endpoints (Click to expand)</strong></summary>

| Module | Endpoints | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public |
| **Auth & Profile** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/google` · `POST /api/auth/complete-google` · `GET /api/auth/me` · `PATCH /api/auth/profile` · `POST /api/auth/change-password` | Public / Auth |
| **Warehouses** | `GET /api/warehouses` · `POST /api/warehouses` · `PATCH /api/warehouses/operating-hours` | Auth / Supervisor |
| **Bays & Slots** | `GET /api/bays` · `POST /api/bays` · `PATCH /api/bays/:id` · `GET /api/slots` | Supervisor / Auth |
| **Bookings** | `GET /api/bookings` · `POST /api/bookings` · `PATCH /api/bookings/:id/reschedule` · `PATCH /api/bookings/:id/vehicle` · `POST /api/bookings/:id/cancel` · `POST /api/bookings/batch-approve` | Supplier / Supervisor |
| **Gate Guard** | `GET /api/guard/queue` · `GET /api/guard/bays` · `POST /api/guard/walk-in` · `POST /api/guard/bookings/:id/check-in` · `POST /api/guard/bookings/:id/check-out` | Guard |
| **Fleet & Audit** | `GET / POST / DELETE /api/trucks` · `GET /api/events` | Supplier / Supervisor |
| **Live Tracking** | `GET /api/tracking/inbound` · `GET /api/driver-pass/:token` · `POST /api/driver-pass/:token/location` | Auth / Public Token |

</details>

---

## Local Development Setup

### 1. Clone & Install
```bash
git clone https://github.com/ryan54383/DockGate-.git
cd DockGate-
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Environment Variables

Create **`server/.env`**:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/dockgate
JWT_SECRET=your-strong-random-secret
CLIENT_ORIGIN=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

Create **`client/.env`**:
```env
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

### 3. Run Locally
```bash
# Terminal 1 — Express API (auto-creates Keystone Cargo Hub & 8 bays on first boot)
npm --prefix server run dev

# Terminal 2 — Vite React dev server
npm --prefix client run dev
```

### 4. Test & Build
```bash
npm test        # Runs backend state-machine & IST slot unit tests
npm run build   # Builds production client bundle (client/dist)
```

---

## Cloud Deployment

| Service | Root Directory | Build / Start Command | Required Env Vars |
| :--- | :--- | :--- | :--- |
| **Render (API)** | `server` | `npm install` / `npm start` | `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `CLIENT_ORIGIN` |
| **Vercel (Web)** | `client` | `npm run build` (`dist`) | `VITE_GOOGLE_CLIENT_ID` |
| **MongoDB Atlas** | Cloud Cluster | Network Access `0.0.0.0/0` | Connected via `MONGODB_URI` |
| **Google Cloud** | OAuth 2.0 Client | Add live Vercel URL to Authorized JS Origins & Redirect URIs | Shared Client ID across Vercel & Render |

---

<div align="center">

Built with React, Node.js & MongoDB · **DockGate (2026)**

</div>

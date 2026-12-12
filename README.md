# DockGate

**Warehouse Loading-Bay Scheduling, Live Road Tracking & 4-Digit Gate-Pass Management System**

DockGate replaces paper gate registers and unscheduled truck queues with a real-time, role-isolated full-stack platform for **Suppliers**, **Gate Security Guards**, and **Dock Supervisors**—plus zero-login **Driver Pass** links.

---

## Key Features

### 1. Supplier & Carrier Portal
- **3-Step Slot Dispatch**: Select a truck (auto-rotates between 2 dedicated drivers and locks active drivers as `On Trip` until checkout) → pick an open 1-hour IST slot with live bay availability → confirm & issue a 4-digit Gate PIN.
- **Zero-Login Driver Pass**: Every booking generates a public `/pass/:token` link with the 4-digit PIN, assigned bay, Google Maps directions, WhatsApp share, and optional live phone GPS sharing.
- **Saved Fleet Management**: 3-column fleet directory with live search, driver assignment status, and Add/Remove truck CRUD.
- **Live Fleet Tracking, Delivery History & Facility Directory**: Real-time approach map, CSV delivery exports, and live bay/weight capability breakdown per warehouse.

### 2. Gate Security Guard Console (Zero PO / Commercial Data Leakage)
- **Instant PIN & Plate Check-In**: Verify arriving vehicles by 4-digit Gate PIN or license plate and check them In/Out with one tap.
- **Strict Database-Level Privacy**: Guard queries explicitly strip Purchase Orders, challans, and supplier commercial details.
- **Walk-In Entry, Bay Status & Overstay Alerts**: Register unscheduled trucks into open bays, monitor live docking apron occupancy, track late/overstaying trucks, and print shift summaries.

### 3. Dock Supervisor Command Board
- **Live Schedule Board & Inline Bay Control**: Open/close any loading bay, customize per-bay operating hours (IST), and auto-reassign upcoming bookings to open matching bays during maintenance.
- **Capacity by Truck Type & Live Yard Map**: Real-time bay utilization across `Standard`, `Cold / Reefer`, `Flatbed`, and `Hazmat`, paired with an interactive Leaflet + OSRM driving road map.
- **Bay Analytics (Recharts)**: 4 live interactive charts—Hourly Arrivals, Status Mix Donut, Capacity vs. Demand by Truck Type, and Turnaround Dwell Time vs. 45-minute target.
- **Append-Only Gate Log**: Full 7-column audit table of every check-in, check-out, reassignment, and status change with CSV export.

### 4. Security & Multi-User Isolation
- **Google OAuth 2.0 + Email/Password Auth**: Dynamic 1-step role registration for new accounts (GSTIN/Plate/RC verification for Suppliers; unique Staff IDs `SUP01–SUP02` for Supervisors and `GRD01–GRD20` for Guards).
- **Per-Tab Session Isolation**: JWTs are stored in `sessionStorage` so multiple roles can be open simultaneously in different browser tabs without collision, and closing the browser logs out cleanly.
- **Zero Double-Booking Guarantee**: Enforced via a partial unique compound index on `(bayId, slotStart)` in MongoDB.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Lucide React, Recharts, Leaflet + OpenStreetMap + OSRM, `@react-oauth/google`, Motion / React Bits |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, Helmet, CORS |
| **Database** | MongoDB Atlas (6 collections with compound & partial unique indexes) |
| **Deployment** | Vercel (Frontend + `/api/*` rewrite proxy) · Render (Node.js API) · MongoDB Atlas |

---

## Architecture Overview

```mermaid
flowchart LR
  User["Browser (Supplier / Guard / Supervisor)"] --> Vercel["Vercel (React + Vite)"]
  Vercel -->|"/api/* rewrite"| Render["Render (Node.js + Express API)"]
  Render --> Auth["JWT / Google OAuth + RBAC + Zod"]
  Auth --> Service["Booking & Tracking Services"]
  Service --> Atlas[("MongoDB Atlas")]
  User -->|"Road routes"| OSRM["OSRM Public Routing + OpenStreetMap"]
```

---

## Project Structure

```text
DockGate/
├── client/                         # React + Vite frontend
│   ├── public/                     # Favicon & warehouse/truck photography
│   ├── src/
│   │   ├── components/             # AppShellLayout, WarehouseMap, SupervisorAnalyticsCharts, BrandMark, reactbits/
│   │   ├── context/                # AuthContext (JWT + role state)
│   │   ├── lib/                    # api.js (sessionStorage + cold-start retries), format.js
│   │   ├── pages/                  # LandingPage, LoginPage, SupplierDashboard, GuardDashboard, SupervisorDashboard, DriverPassPage, SettingsPage
│   │   └── App.jsx                 # Role-based routing & ClickSpark root
│   └── vercel.json                 # SPA fallback + /api/* proxy to Render
│
└── server/                         # Node.js + Express backend
    ├── src/
    │   ├── config/                 # db.js, env.js
    │   ├── constants/              # roles.js, bookingStates.js
    │   ├── middleware/             # auth.js (JWT + RBAC), rateLimit.js, errorHandler.js
    │   ├── models/                 # User, Warehouse, Bay, Truck, Booking, GateEvent
    │   ├── routes/                 # auth, warehouses, bays, slots, bookings, guard, events, trucks, driverPass, tracking
    │   ├── services/               # bookingService.js, keystoneBootstrap.js
    │   ├── utils/                  # dateUtils.js, errors.js
    │   ├── app.js                  # Express app & route mounting
    │   └── index.js                # Server entry + MongoDB bootstrap
    └── tests/                      # Automated Node unit tests
```

---

## Core API Endpoints

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public |
| **Auth & Profile** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/complete-google`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `POST /api/auth/change-password` | Public / Auth |
| **Warehouses** | `GET /api/warehouses`, `POST /api/warehouses`, `PATCH /api/warehouses/operating-hours` | Auth / Supervisor |
| **Bays & Slots** | `GET /api/bays`, `POST /api/bays`, `PATCH /api/bays/:id`, `GET /api/slots` | Supervisor / Auth |
| **Bookings** | `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id/reschedule`, `PATCH /api/bookings/:id/vehicle`, `POST /api/bookings/:id/cancel`, `POST /api/bookings/batch-approve` | Supplier / Supervisor |
| **Gate Guard** | `GET /api/guard/queue`, `GET /api/guard/bays`, `POST /api/guard/walk-in`, `POST /api/guard/bookings/:id/check-in`, `POST /api/guard/bookings/:id/check-out` | Guard |
| **Fleet & Audit** | `GET/POST/DELETE /api/trucks`, `GET /api/events` | Supplier / Supervisor |
| **Live Tracking** | `GET /api/tracking/inbound`, `GET /api/driver-pass/:token`, `POST /api/driver-pass/:token/location` | Auth / Public Token |

---

## Local Development Setup

### Prerequisites
- Node.js `>= 20`
- MongoDB Atlas cluster (or local MongoDB instance)
- Google Cloud OAuth 2.0 Web Client ID (for Google Sign-In)

### 1. Clone & Install
```bash
git clone https://github.com/ryan54383/DockGate-.git
cd DockGate-
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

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

### 3. Run Backend & Frontend
```bash
# Terminal 1 — Start Express API (auto-creates Keystone Cargo Hub & 8 bays on first boot)
npm --prefix server run dev

# Terminal 2 — Start Vite React dev server
npm --prefix client run dev
```

### 4. Run Tests & Production Build
```bash
npm test        # Runs backend state-machine & IST slot unit tests
npm run build   # Builds optimized production client bundle
```

---

## Deployment

- **Backend (Render)**: Root directory `server`, Build command `npm install`, Start command `npm start`. Set `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, and `CLIENT_ORIGIN`.
- **Frontend (Vercel)**: Root directory `client`, Build command `npm run build`, Output directory `dist`. Set `VITE_GOOGLE_CLIENT_ID`. `client/vercel.json` proxies `/api/*` directly to Render.
- **Google Cloud Console**: Add your live Vercel URL under **Authorized JavaScript origins** and **Authorized redirect URIs**.

---

## License

Built for the React Full-Stack Project Expo (2026).

# SwiftParcel – Final Practical Examination Audit Report

**Audit Date:** 2026-12-08  
**Project:** SwiftParcel – Courier Booking & Tracking System  
**Overall Completion Status:** **READY FOR SUBMISSION (Backend, Build, Caching, Async Events & Docs Verified; Interactive Browser UI Requires Manual Click-Through)**

---

## 1. Requirement Checklist (SET A Examination Audit)

### A. Backend Verification

| Requirement | Status | Evidence / File Location | Required Correction |
|---|---|---|---|
| MongoDB connection before server listen | **PASS** | `backend/config/db.js`, `backend/server.js` (`startServer` awaits `connectDB()`) | None |
| Mongoose models (`Customer`, `Hub`, `Parcel`) with explicit collections | **PASS** | `backend/models/Customer.js` (`customers`), `Hub.js` (`hubs`), `Parcel.js` (`parcels`, compound index `{ customerId: 1, createdAt: -1 }`) | None |
| Password hashing & protection (`select: false`, omitted in responses) | **PASS** | `Customer.js` (`bcryptjs` pre-save hook, `select: false`), `authController.js` | None |
| JWT authentication & 1-hour expiry | **PASS** | `authController.js` (`expiresIn: '1h'`), `middleware/authGuard.js` | None |
| Customer & Agent role authorization | **PASS** | `middleware/authorize.js`, `routes/hubRoutes.js`, `routes/parcelRoutes.js` | None |
| Required REST endpoints & HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) | **PASS** | Verified via live API test suite (`test_api.js`) | None |
| Server-side parcel charge (`50 + 20 * weightKg`, `× 1.5` express, rounded) | **PASS** | `controllers/parcelController.js` (`calculateParcelCharge`); verified `₹100` standard & `₹150` express for `2.5 kg` | None |
| Operational hub validation on booking | **PASS** | `parcelController.js` (`!originHub || !originHub.isOperational` → `400`) | None |
| Parcel cancellation allowed only when `booked` & by owner | **PASS** | `parcelController.js` (`cancelParcel`); verified `403` for non-owner and `400` on re-cancel | None |
| Sequential parcel status transitions (`booked → in-transit → out-for-delivery → delivered`) | **PASS** | `parcelController.js` (`ALLOWED_NEXT_STATUS`); verified skipping/updating `delivered` or `cancelled` returns `400` | None |
| Request logger, authGuard, validateParcel, 404 & global error handler (no stack traces) | **PASS** | `middleware/requestLogger.js`, `authGuard.js`, `validateParcel.js`, `errorHandler.js` | None |
| `GET /api/v1/parcels/my` filters by customer, sorts newest first, populates `originHubId` | **PASS** | `parcelController.js` (`getMyParcels`); verified via API test suite | None |
| `NodeCache` 60s TTL, `X-Cache` headers & hub PATCH invalidation | **PASS** | `backend/config/cache.js`, `controllers/hubController.js`; verified via `npm run test:cache` | None |
| `EventEmitter` notification does not delay HTTP `201` | **PASS** | `events/parcelEvents.js`, `listeners/notificationListener.js`, `parcelController.js`; verified via `npm run test:notify` | None |

### B. Frontend Verification

| Requirement | Status | Evidence / File Location | Required Correction |
|---|---|---|---|
| Frontend lint (`oxlint`) & production build (`vite build`) | **PASS** | `npm run lint` (`0` errors, `1` warning on `useAuth`), `npm run build` (`333ms`) | None (optional: split `useAuth` hook to remove HMR fast-refresh warning) |
| Axios instance with `VITE_API_URL` & Bearer interceptor | **PASS** (code) | `frontend/src/services/api.js`, `frontend/.env`, `frontend/.env.example` | Manual browser check recommended |
| Login, registration & logout + `localStorage` persistence | **NOT VERIFIED** (in live Chrome; code inspected) | `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/LoginPage.jsx` | Verify interactively in browser |
| Protected routes & agent-only route protection | **NOT VERIFIED** (in live Chrome; code inspected) | `frontend/src/components/ProtectedRoute.jsx`, `frontend/src/App.jsx` | Verify `/agent` redirect for customer vs agent in browser |
| `BookParcelPage` operational hubs & live charge calculation | **NOT VERIFIED** (in live Chrome; code inspected) | `frontend/src/pages/BookParcelPage.jsx` | Verify interactively in browser |
| `MyParcelsPage` API fetch, `"Unable to load your parcels. Please try again."`, `401` logout/redirect | **NOT VERIFIED** (in live Chrome; code inspected) | `frontend/src/pages/MyParcelsPage.jsx` | Verify interactively in browser |
| `ParcelCard` props, status colors, `EXPRESS` tag, Cancel button (`booked` only) & `_id` cancel URL | **NOT VERIFIED** (in live Chrome; code inspected) | `frontend/src/components/ParcelCard.jsx`, `MyParcelsPage.jsx` | Verify interactively in browser |
| Status dropdown filtering & empty state | **NOT VERIFIED** (in live Chrome; code inspected) | `frontend/src/pages/MyParcelsPage.jsx` | Verify interactively in browser |
| `AgentPanel` `React.lazy` & `Suspense` with `"Loading agent tools…"` | **PASS** (build + code) | `frontend/src/App.jsx`; `vite build` emits `AgentPanel-CdG3Lqpi.js` (`5.78 kB`) | Verify lazy chunk load in browser network tab |

### C. Performance, Async & Submission Requirements

| Requirement | Status | Evidence / File Location | Required Correction |
|---|---|---|---|
| Cache benchmark with 3 `MISS` and 3 `HIT` runs + hub restoration | **PASS** | `backend/scripts/testCache.js`; `MISS` avg `4.97 ms`, `HIT` avg `2.36 ms`; hub state restored | None |
| 2-second async SMS simulation returning HTTP `201` first | **PASS** | `npm run test:notify`: HTTP `201` in `24.38 ms`, `[NOTIFY] done` ~2.01s later | None |
| Submission structure (`/frontend`, `/backend`, `README.md`, `.env.example`) | **PASS** (fixed during audit) | Created root `.env.example` alongside `backend/.env.example` & `frontend/.env.example` | None |
| `.env` files excluded from Git | **PASS** | Root `.gitignore` excludes `.env`, `.env.local`, `.env.*.local`, `node_modules/`, `dist/` | None |
| README includes install/run, MongoDB setup, RMM level, lazy-loading bundle comparison, cache table & scaling analysis | **PASS** (fixed during audit) | Updated `README.md` with MongoDB setup, RMM Level 2 justification, measured before/after bundle sizes, 3 MISS / 3 HIT table, and 3-instance scaling analysis | None |

---

## 2. Tests Actually Executed and Results

1. **Frontend Lint (`cd frontend && npm run lint`):**
   - Result: **PASS** (`0` errors, `1` warning: `react(only-export-components)` for `useAuth` in `src/context/AuthContext.jsx`).
2. **Frontend Production Build Comparison (`cd frontend && npm run build`):**
   - Eager baseline (measured temporarily during audit): `index.js` = `352.43 kB` (`111.40 kB` gzip).
   - Lazy `AgentPanel` build (final state): `index.js` = `348.86 kB` (`111.23 kB` gzip) + `AgentPanel-CdG3Lqpi.js` = `5.78 kB` (`1.89 kB` gzip), built in `333ms`.
3. **Full Backend API Integration Suite (`test_api.js` against `npm run dev` + `SwiftParcelDB`):**
   - Result: **ALL_TESTS_PASSED** — verified `GET /api/v1/health`, `GET /api/v1/hubs`, `POST /api/v1/auth/register` (`201` & `409`), `POST /api/v1/auth/login` (`200` & `401`), `POST /api/v1/parcels` (`201`, `400`, `401`, server charges), `GET /api/v1/parcels/my`, `PATCH /api/v1/parcels/:id/cancel` (`200`, `400`, `403`), `PATCH /api/v1/hubs/:id` (`200`, `403`), `PATCH /api/v1/parcels/:id/status` (sequential + invalid transitions), and `404`/`CastError` `400`.
4. **Cache Benchmark (`cd backend && npm run test:cache` against `npm run dev`):**
   - Result: **PASS** — Request 1 `MISS` (`5.15 ms`), Request 2 `MISS` (`4.96 ms`), Request 3 `MISS` (`4.81 ms`), Request 4 `HIT` (`3.33 ms`), Request 5 `HIT` (`2.17 ms`), Request 6 `HIT` (`1.59 ms`).
   - Averages: `MISS = 4.97 ms`, `HIT = 2.36 ms`.
   - Verified `Bengaluru Tech Hub` restored to original `isOperational=true` (`DB_HUB_STATES_RESTORED: true`).
5. **Asynchronous Notification Timing (`cd backend && npm run test:notify` against `npm run dev`):**
   - Result: **PASS** — Request sent `2026-12-08T09:20:48.251Z`, `[NOTIFY] start` at `09:20:48.271Z`, HTTP `201` received at `09:20:48.275Z` (`24.38 ms`), MongoDB record verified, `[NOTIFY] done` logged at `09:20:50.280Z` (~2.01s after HTTP `201`).
6. **Live HTTP Dev Server Check (earlier in integration phase):**
   - Verified Vite (`http://localhost:5173`) returned HTTP `200` across `/`, `/book`, `/my-parcels`, `/agent` and backend (`http://localhost:5000`) processed live register/login/hub/parcel/cancel/agent API calls.
7. **Automated Browser UI Click-Through:**
   - **Not Executed:** Chrome DevTools MCP could not attach (`DevToolsActivePort` not found because Chrome remote debugging was not enabled).

---

## 3. Files Changed During the Audit

- [c:\Users\Dhruv\OneDrive\Documents\AWDF_External\.env.example](file:///c:/Users/Dhruv/OneDrive/Documents/AWDF_External/.env.example) (created root environment example file for submission structure)
- [c:\Users\Dhruv\OneDrive\Documents\AWDF_External\README.md](file:///c:/Users/Dhruv/OneDrive/Documents/AWDF_External/README.md) (added MongoDB setup, Richardson Maturity Model Level 2 justification, measured before/after lazy-loading bundle size table, and complete run commands)
- [c:\Users\Dhruv\OneDrive\Documents\AWDF_External\frontend\src\App.jsx](file:///c:/Users/Dhruv/OneDrive/Documents/AWDF_External/frontend/src/App.jsx) (verified lazy-loading baseline vs code-split build and restored `React.lazy` + `Suspense`)
- [c:\Users\Dhruv\OneDrive\Documents\AWDF_External\FINAL_AUDIT_REPORT.md](file:///c:/Users/Dhruv/OneDrive/Documents/AWDF_External/FINAL_AUDIT_REPORT.md) (created this audit report)

---

## 4. Remaining Issues & Manual Verification Required

- **Remaining Code Issues:** None blocking (`oxlint` has 1 non-blocking fast-refresh warning in `AuthContext.jsx` for exporting `useAuth` alongside `AuthProvider`).
- **Manual Browser Verification Still Required:**
  1. Start backend and frontend, open `http://localhost:5173` in a browser.
  2. Register a customer, log in, refresh `/my-parcels` to visually confirm `localStorage` persistence.
  3. Book a Standard and Express parcel on `/book` (verify live `Estimated charge: ₹XXX` and operational-only hub dropdown).
  4. Verify status dropdown filtering, `EXPRESS` badge, and cancelling a `booked` parcel on `/my-parcels`.
  5. Verify `/agent` redirects customers to `/my-parcels`, and verify an `agent` account (created in MongoDB Compass) sees `Agent Panel`, loads the lazy chunk, and advances parcel status / toggles hub status.

---

## 5. Exact Commands to Start Frontend and Backend

### Backend
```bash
cd backend
npm install
npm run seed
npm run dev
```

### Frontend (in a separate terminal)
```bash
cd frontend
npm install
npm run dev
```

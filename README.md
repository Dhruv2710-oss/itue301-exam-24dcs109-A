# SwiftParcel – Courier Booking & Tracking System

SwiftParcel is a full-stack courier booking and parcel tracking web application built with the MERN-style JavaScript stack (MongoDB, Express.js, React.js with Vite, and Node.js).

## Technology Stack

- **Frontend:** React.js (JavaScript) with Vite, React Router DOM, Axios, and CSS
- **Backend:** Node.js with Express.js
- **Database:** MongoDB with Mongoose (managed via MongoDB Compass)
- **Security, Caching & Async Events:** `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `node-cache`, Node.js `events` (`EventEmitter`)

## Project Structure

```text
AWDF_External/
├── backend/         # Express.js REST API server, Mongoose models, middleware & scripts
├── frontend/        # React + Vite client application
├── .env.example     # Combined environment variable reference
├── .gitignore
└── README.md
```

## MongoDB Setup

1. Install and start **MongoDB Community Server** locally on port `27017` (`mongodb://127.0.0.1:27017`).
2. Open **MongoDB Compass** and connect to `mongodb://127.0.0.1:27017/SwiftParcelDB` (the database and collections `customers`, `hubs`, and `parcels` are created automatically on seed/write).
3. Configure `backend/.env` using `backend/.env.example` (or the root `.env.example` reference):
   - `PORT=5000`
   - `MONGO_URI=mongodb://127.0.0.1:27017/SwiftParcelDB`
   - `JWT_SECRET=your_jwt_secret_key_here`
4. Seed initial courier hubs (3 operational, 1 non-operational) into MongoDB:

```bash
cd backend
npm run seed
```

## Installation and Run Instructions

### 1. Backend Setup

```bash
cd backend
npm install
npm run seed
npm run dev
```

- Production start: `npm start`
- Health check endpoint: `GET http://localhost:5000/api/v1/health`
- Cache benchmark: `npm run test:cache` (requires backend running)
- Async notification test: `npm run test:notify` (requires backend running)

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Ensure `frontend/.env` defines:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Start the frontend development server:

```bash
npm run dev
```

Build for production or run linter:

```bash
npm run build
npm run lint
```

## REST API Architecture & Richardson Maturity Model

SwiftParcel implements **Richardson Maturity Model Level 2 (Resources + HTTP Verbs + Semantic Status Codes)**:

- **Resource-oriented URIs:** Endpoints represent domain resources and clear sub-resource state transitions under `/api/v1/auth/*`, `/api/v1/hubs`, `/api/v1/hubs/:id`, `/api/v1/parcels`, `/api/v1/parcels/my`, `/api/v1/parcels/:id/cancel`, and `/api/v1/parcels/:id/status`.
- **Standard HTTP Methods:** Uses `GET` for safe retrieval, `POST` for resource creation and auth actions, and `PATCH` for partial state updates (toggling hub operational status, cancelling a parcel, advancing parcel status).
- **Meaningful HTTP Status Codes:** Returns `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (duplicate email/tracking ID), and `500 Internal Server Error` without exposing stack traces.
- **Why Level 2 (and not Level 3):** Responses return structured JSON payloads rather than HATEOAS `_links` hypermedia controls.

## Frontend Code Splitting (Before vs. After Lazy Loading)

`AgentPanel` is loaded on demand via `React.lazy()` and `<Suspense fallback={...}>` (`"Loading agent tools…"`) in `frontend/src/App.jsx`, preventing customer users from downloading agent-only code during initial load.

Measured with `npm run build` (`vite build`) on the integrated frontend:

| Build Configuration | Main JS Bundle | Lazy `AgentPanel` Chunk | Total Initial JS (Uncompressed / Gzip) |
|---|---|---|---|
| **Before** (Eager import of `AgentPanel`) | `352.43 kB` (`111.40 kB` gzip) | `—` | `352.43 kB` / `111.40 kB` |
| **After** (`React.lazy` + `Suspense`) | `348.86 kB` (`111.23 kB` gzip) | `5.78 kB` (`1.89 kB` gzip) | `348.86 kB` / `111.23 kB` |

## Performance Optimization and Asynchronous Processing

### A. Hub Caching Performance (`node-cache`)

`GET /api/v1/hubs` caches hub records in memory with a 60-second TTL (`X-Cache: MISS` on initial database read, `X-Cache: HIT` on subsequent cached reads), and `PATCH /api/v1/hubs/:id` invalidates the cache key after a successful update.

Actual measurements collected via `npm run test:cache` against `http://localhost:5000/api/v1/hubs` (3 genuine MISS requests after `PATCH /api/v1/hubs/:id` cache invalidation, followed by 3 HIT requests from the populated cache):

| Request | Cache Header | Response Time |
|---|---|---|
| Request 1 | MISS | 5.15 ms |
| Request 2 | MISS | 4.96 ms |
| Request 3 | MISS | 4.81 ms |
| Request 4 | HIT | 3.33 ms |
| Request 5 | HIT | 2.17 ms |
| Request 6 | HIT | 1.59 ms |

- **Average MISS response time:** `4.97 ms` (3 requests)
- **Average HIT response time:** `2.36 ms` (3 requests)

### B. Asynchronous Notifications with `EventEmitter`

- **Why `EventEmitter` is used:** It decouples core parcel booking persistence from secondary side effects (such as SMS/email dispatch) using a clean publish-subscribe pattern inside Node.js.
- **How `parcel-booked` works:** After `POST /api/v1/parcels` validates input and saves the new parcel document to MongoDB, the controller emits a `parcel-booked` event on a shared `ParcelEventEmitter` instance with `{ trackingId, destinationCity, customerEmail }`.
- **Why notification processing is asynchronous:** The registered listener in `backend/listeners/notificationListener.js` logs `[NOTIFY] start` and simulates a 2-second SMS dispatch using `setTimeout` without blocking the Express request lifecycle or returning a promise that the route handler awaits.
- **Preventing response delays:** Because the booking controller emits `parcel-booked` and immediately returns HTTP `201`, clients receive fast confirmation (`24.38 ms` measured end-to-end) even though the simulated SMS completes ~2 seconds later (`[NOTIFY] done`).

### C. Horizontal Scaling Analysis (3 Backend Instances)

- When running 3 backend instances behind a load balancer, in-memory `NodeCache` lives separately inside each Node.js process, so different instances can hold stale or inconsistent hub data.
- Updating a hub via `PATCH /api/v1/hubs/:id` on one instance only clears that instance's local cache and does not automatically invalidate the caches on the other two instances.
- An in-process `EventEmitter` only delivers events to listeners registered within the same process that emitted the event, offering no cross-instance delivery or durability if a process restarts.
- Replacing `NodeCache` with **Redis** provides a centralized, shared cache with cross-instance invalidation.
- Replacing in-process `EventEmitter` notification timers with **RabbitMQ**, **BullMQ**, or **Redis Streams** provides durable, distributed asynchronous messaging and background job processing across all instances.

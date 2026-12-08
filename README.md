# MediSlot

MediSlot is a full-stack clinic appointment booking system that lets patients register, browse available doctors with transparent in-person and video consultation fees, book non-overlapping time slots, and manage bookings, while allowing doctors to toggle availability and advance appointment statuses.

## Tech Stack

- **Frontend:** React (Vite, JavaScript), React Router (`react-router-dom`), plain CSS
- **Backend:** Node.js, Express.js (CommonJS), Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `events` (`EventEmitter`)
- **Database:** MongoDB Atlas (collections: `User`, `Doctor`, `Appointment`)

## MongoDB Atlas Setup & Environment Keys

1. Create a free **M0** cluster in MongoDB Atlas.
2. Create a database user and allow Network Access (`0.0.0.0/0` for lab testing).
3. Copy the connection string and include `/medislot` before the `?` query string.
4. Create `backend/.env` (never commit real `.env` files) with:
   - `MONGO_URI`
   - `JWT_SECRET`
   - `PORT` (default `5000`)
5. Create `frontend/.env` with:
   - `VITE_API_URL` (for example `http://localhost:5000/api/v1`)

## Running the Project

### Run Backend

```bash
cd backend
npm install
npm run seed
npm start
```

To run the automated smoke test against a running backend:

```bash
cd backend
npm run smoke
```

### Run Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Endpoint Table

Base path: `/api/v1`

| Method | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Health check |
| `POST` | `/api/v1/auth/register` | Public | Register patient (`role` forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials and issue 1h JWT |
| `GET` | `/api/v1/doctors` | Public | List doctors sorted by name (`node-cache`, 60s TTL) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate doctor cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (server fee, clash check, async reminder) |
| `GET` | `/api/v1/appointments/my` | Patient | List own appointments newest first with doctor populated |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (`403` if not owner) |
| `GET` | `/api/v1/appointments/doctor/today` | Doctor | List today's non-cancelled queue (all doctors if unlinked) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status one step forward only |

## Richardson Maturity Model

MediSlot is at **Richardson Maturity Model Level 2**.
It exposes distinct resource-oriented URIs (`/doctors`, `/appointments`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), but responses do not embed hypermedia (`HATEOAS`) navigation links so it is not Level 3.

## Bundle Size Evidence

| Stage | Main JS Chunk (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| :--- | :--- | :--- |
| Before lazy loading | `274.04 kB` (`86.23 kB` gzip) | N/A |
| After lazy loading | `275.76 kB` (`86.95 kB` gzip) | `0.57 kB` (`0.32 kB` gzip) |

*Interpretation: Wrapping `DoctorPanel` in `React.lazy` splits doctor-only UI into a separate `0.57 kB` on-demand chunk so patient visits never download it upfront (while Vite's dynamic preload helper adds ~1.7 kB to the initial shell).*

## Cache Timing Evidence

| Request # | Cache State (`X-Cache`) | Response Time (ms) |
| :--- | :--- | :--- |
| 1 | `MISS` | TO BE FILLED BY STUDENT |
| 2 | `MISS` | TO BE FILLED BY STUDENT |
| 3 | `MISS` | TO BE FILLED BY STUDENT |
| **Average MISS** | `MISS` | **TO BE FILLED BY STUDENT** |
| 4 | `HIT` | TO BE FILLED BY STUDENT |
| 5 | `HIT` | TO BE FILLED BY STUDENT |
| 6 | `HIT` | TO BE FILLED BY STUDENT |
| **Average HIT** | `HIT` | **TO BE FILLED BY STUDENT** |

*Interpretation: TO BE FILLED BY STUDENT*

## Scaling Analysis

- `node-cache` lives in each instance's local memory, so three backend instances would hold different copies and a `PATCH` invalidation would only clear one of them; moving to a shared external cache such as Redis keeps all instances consistent.
- The `EventEmitter` runs in-process, so pending reminders are lost if an instance crashes and events are not shared across instances; production deployments should replace it with a durable message queue such as BullMQ (with Redis) or RabbitMQ.
- The `findOne` slot clash check is not atomic across concurrent requests from multiple instances because two instances can both read the slot as free before either writes; a unique partial index on `(doctorId, date, timeSlot)` for non-cancelled appointments plus mapping error `11000` to `409` prevents double booking at the database layer.
- JWT keeps authentication stateless so any backend instance can verify requests independently without sticky sessions, meaning all shared mutable state (caches, queues, and slot locks) must live in external services.

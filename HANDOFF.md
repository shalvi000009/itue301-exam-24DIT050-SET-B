# MediSlot — Student Handoff & Manual Tasks

## Commands to Run

### 1. Backend
```powershell
cd backend
npm install
npm run seed
npm start
```

### 2. Smoke Tests (while backend is running)
```powershell
cd backend
npm run smoke
```

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```

To build and preview the production bundle (for Phase 9 Slow 3G verification):
```powershell
cd frontend
npm run build
npm run preview
```

## Seeded Login Credentials

| Role | Email | Password | Phone |
| :--- | :--- | :--- | :--- |
| Doctor | `doctor@medislot.com` | `Doctor@123` | `9999999999` |
| Patient | `patient@medislot.com` | `Patient@123` | `9876543210` |

## Remaining Manual Tasks (Student Action Required)

| When | Manual task |
| :--- | :--- |
| Before Phase 1 | Create `backend/.env` (`MONGO_URI`, `JWT_SECRET`, `PORT`) and `frontend/.env` (`VITE_API_URL`). Atlas: free M0 cluster, database user, Network Access `0.0.0.0/0`, copy the connection string and add `/medislot` before the `?`. Generate a secret with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` *(Verify `.env` values are in place; never commit `.env`.)* |
| After Phase 1 | Run `npm run seed`. Open MongoDB Compass or Atlas and confirm 4 doctors (one unavailable) and the two test users. |
| After Phase 4 | In Postman or Thunder Client: screenshot `POST /appointments` returning `201`; screenshot the `409` for a double-booked slot; screenshot the `409` duplicate-email JSON; screenshot a saved `Appointment` document in Compass. Save all in `/screenshots`. |
| After Phase 5 | Record 3 `MISS` and 3 `HIT` response times (ms) for `GET /doctors` in Postman; screenshot `X-Cache: MISS` then `HIT`; book an appointment and screenshot the terminal where the `POST` log line appears before `[REMINDER] done`. Put times and averages in `README.md`. |
| After Phase 8 | Log in as a patient with appointments in several statuses and screenshot `MyAppointmentsPage` with cards, status badges and both filters. |
| After Phase 9 | Screenshot the build output showing the separate `DoctorPanel` chunk. Run `npm run preview`, open DevTools, Network, throttle to Slow 3G, load the app, then log in as `doctor@medislot.com` and open `/doctor`; screenshot the chunk downloading only then. |
| Final | Build the PDF report `24DIT050_SetB_Report.pdf` with the screenshots in the order given by the exam paper, each with a caption. Run `git rev-parse HEAD` after the last push to get the final commit SHA. Submit the repo link, the SHA and the PDF in the Google Form before the window closes. |
| Viva | Be ready to explain every file: JWT payload and expiry, bcrypt, middleware order, why fee is derived in render, how `409` is detected and the multi-instance race, TTL plus invalidation, why the reminder does not block, and how `React.lazy` made a separate chunk. |

### Git Commit Check Before Pushing
```powershell
git status
git ls-files | Select-String "\.env"
```
Confirm only `.env.example` files appear (never `backend/.env` or `frontend/.env`).

## Assumptions & Known Limitations

- **`visitType` omission:** In `validateAppointment.js`, if `visitType` is omitted on `POST /api/v1/appointments`, it defaults to `"in-person"` per the schema; any provided value outside `"in-person"` or `"video"` returns `400`.
- **Doctor status payload:** `PATCH /api/v1/appointments/:id/status` checks that a provided `status` matches the exact next forward step (`booked` -> `checked-in` -> `in-consultation` -> `completed`); if `status` is omitted, it advances one step forward unless already `completed` or `cancelled`.
- **Doctor queue linking:** `doctor@medislot.com` has `doctorProfile: null` so it views today's non-cancelled queue for all seeded doctors; setting `doctorProfile` to a `Doctor` `_id` restricts `/appointments/doctor/today` to that doctor.
- **Single-instance state:** `node-cache` and `EventEmitter` are in-process, and the `findOne` slot clash check is non-atomic across multiple server instances (documented in `README.md` Scaling Analysis).
- **Manual evidence pending:** `README.md` **Cache Timing Evidence** rows remain marked `TO BE FILLED BY STUDENT` until you record the 3 `MISS` and 3 `HIT` times in Postman.

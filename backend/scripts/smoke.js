// Load PORT and MONGO_URI from backend/.env without hardcoding secrets.
require("dotenv").config();

const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api/v1`;

// Helper to run an HTTP request and parse JSON safely.
const request = async (path, options = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, headers: response.headers, body };
};

const runSmokeTests = async () => {
  const createdAppointmentIds = [];
  let passed = 0;
  let failed = 0;

  const logCheck = (name, expected, actual, extra = "") => {
    const ok = expected === actual;
    if (ok) passed += 1;
    else failed += 1;
    const tag = ok ? "PASS" : "FAIL";
    const suffix = extra ? ` (${extra})` : "";
    console.log(`[${tag}] ${name} -> expected ${expected}, actual ${actual}${suffix}`);
  };

  try {
    // Login as seeded patient and seeded doctor.
    const patientLogin = await request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "patient@medislot.com",
        password: "Patient@123"
      })
    });
    const doctorLogin = await request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "doctor@medislot.com",
        password: "Doctor@123"
      })
    });

    if (patientLogin.status !== 200 || doctorLogin.status !== 200) {
      throw new Error("Seeded user login failed. Run npm run seed first.");
    }

    const patientToken = patientLogin.body.data.token;
    const doctorToken = doctorLogin.body.data.token;

    // 1. Register duplicate email -> 409.
    const dupReg = await request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Duplicate Patient",
        email: "patient@medislot.com",
        phone: "9876543210",
        password: "Password@123"
      })
    });
    logCheck("Register duplicate email", 409, dupReg.status);

    // 2. Register with role "admin" saves as "patient".
    const uniqueEmail = `smoke_${Date.now()}@medislot.com`;
    const adminAttempt = await request("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Smoke Patient",
        email: uniqueEmail,
        phone: "9111111111",
        password: "Password@123",
        role: "admin"
      })
    });
    const savedRole = adminAttempt.body?.data?.role;
    logCheck(
      "Register with role admin saves patient",
      "201:patient",
      `${adminAttempt.status}:${savedRole}`
    );

    const otherLogin = await request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: uniqueEmail, password: "Password@123" })
    });
    const otherToken = otherLogin.body.data.token;

    // Fetch doctors to locate one available and one unavailable doctor.
    const docsRes = await request("/doctors");
    const doctors = docsRes.body.data || [];
    const availableDoctor = doctors.find((d) => d.isAvailable);
    const unavailableDoctor = doctors.find((d) => !d.isAvailable);

    if (!availableDoctor || !unavailableDoctor) {
      throw new Error("Expected both available and unavailable seeded doctors.");
    }

    // Use a random future date (10-309 days ahead) so smoke tests never clash with manual bookings.
    const futureDays = 10 + Math.floor(Math.random() * 300);
    const testDate = new Date(Date.now() + futureDays * 86400000).toISOString().slice(0, 10);

    // 3. Unavailable doctor booking -> 400.
    const unavailBook = await request("/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patientToken}`
      },
      body: JSON.stringify({
        doctorId: unavailableDoctor._id,
        date: testDate,
        timeSlot: "09:00",
        visitType: "in-person"
      })
    });
    logCheck("Unavailable doctor booking", 400, unavailBook.status);

    // 4. Past date booking -> 400.
    const pastBook = await request("/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patientToken}`
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: "2020-01-01",
        timeSlot: "09:00",
        visitType: "in-person"
      })
    });
    logCheck("Past date booking", 400, pastBook.status);

    // 5 & 7. Valid booking (201) + client fee ignored.
    const validBook = await request("/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patientToken}`
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:30",
        visitType: "in-person",
        fee: 1
      })
    });
    if (validBook.body?.data?._id) {
      createdAppointmentIds.push(validBook.body.data._id);
    }
    logCheck("Valid booking", 201, validBook.status);
    logCheck(
      "Client fee ignored",
      availableDoctor.consultationFee,
      validBook.body?.data?.fee,
      "sent fee=1"
    );

    // 6. Same slot again -> 409.
    const clashBook = await request("/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patientToken}`
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:30",
        visitType: "in-person"
      })
    });
    logCheck("Same slot again", 409, clashBook.status);

    // 8. Video fee is 80 percent rounded.
    const videoBook = await request("/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patientToken}`
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "10:00",
        visitType: "video",
        fee: 9999
      })
    });
    if (videoBook.body?.data?._id) {
      createdAppointmentIds.push(videoBook.body.data._id);
    }
    const expectedVideoFee = Math.round(0.8 * availableDoctor.consultationFee);
    logCheck(
      "Video fee is 80 percent",
      `201:${expectedVideoFee}`,
      `${videoBook.status}:${videoBook.body?.data?.fee}`
    );

    // 9. Cancel by another user -> 403.
    const otherCancel = await request(
      `/appointments/${validBook.body.data._id}/cancel`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${otherToken}` }
      }
    );
    logCheck("Cancel by another user", 403, otherCancel.status);

    // 10. Cancel then rebook same slot -> 201.
    const ownerCancel = await request(
      `/appointments/${validBook.body.data._id}/cancel`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${patientToken}` }
      }
    );
    const rebook = await request("/appointments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patientToken}`
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:30",
        visitType: "in-person"
      })
    });
    if (rebook.body?.data?._id) {
      createdAppointmentIds.push(rebook.body.data._id);
    }
    logCheck(
      "Cancel then rebook",
      "200:201",
      `${ownerCancel.status}:${rebook.status}`
    );

    // 11. Doctor status skip (booked -> completed) -> 400.
    const statusSkip = await request(
      `/appointments/${rebook.body.data._id}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${doctorToken}`
        },
        body: JSON.stringify({ status: "completed" })
      }
    );
    logCheck("Doctor status skip", 400, statusSkip.status);

    // 12. Reset cache via doctor toggle (twice to restore original state), then GET /doctors twice -> MISS then HIT.
    await request(`/doctors/${availableDoctor._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` }
    });
    await request(`/doctors/${availableDoctor._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` }
    });

    const firstGet = await request("/doctors");
    const secondGet = await request("/doctors");
    logCheck(
      "GET /doctors cache MISS then HIT",
      "MISS->HIT",
      `${firstGet.headers.get("x-cache")}->${secondGet.headers.get("x-cache")}`
    );

    console.log(`\nSmoke summary: ${passed} passed, ${failed} failed`);
    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    // Delete only the appointments created during this smoke run (retry once on transient TLS errors).
    if (createdAppointmentIds.length > 0 && process.env.MONGO_URI) {
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        try {
          await mongoose.connect(process.env.MONGO_URI);
          await Appointment.deleteMany({ _id: { $in: createdAppointmentIds } });
          await mongoose.disconnect();
          console.log(`Cleaned up ${createdAppointmentIds.length} smoke test appointment(s).`);
          break;
        } catch (cleanupErr) {
          if (attempt === 2) {
            console.error("Cleanup warning:", cleanupErr.message);
          }
        }
      }
    }
  }
};

runSmokeTests().catch((error) => {
  console.error("Smoke test error:", error.message);
  process.exit(1);
});

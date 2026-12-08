const express = require("express");
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getTodayDoctorQueue
} = require("../controllers/appointmentController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateAppointment = require("../middleware/validateAppointment");

const router = express.Router();

// Every appointment route requires a valid JWT.
router.use(authGuard);

// Patient routes.
router.post("/", authorize("patient"), validateAppointment, bookAppointment);
router.get("/my", getMyAppointments);
router.patch("/:id/cancel", cancelAppointment);

// Doctor-only routes for today's queue and forward status updates.
router.get("/doctor/today", authorize("doctor"), getTodayDoctorQueue);
router.patch("/:id/status", authorize("doctor"), updateAppointmentStatus);

module.exports = router;

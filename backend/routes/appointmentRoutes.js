const express = require("express");
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus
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

// Doctor-only route to move an appointment to the next status.
router.patch("/:id/status", authorize("doctor"), updateAppointmentStatus);

module.exports = router;

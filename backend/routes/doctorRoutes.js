const express = require("express");
const {
  getDoctors,
  toggleDoctorAvailability
} = require("../controllers/doctorController");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");

const router = express.Router();

// Public doctor listing route.
router.get("/", getDoctors);

// Doctor-only route to toggle availability.
router.patch("/:id", authGuard, authorize("doctor"), toggleDoctorAvailability);

module.exports = router;

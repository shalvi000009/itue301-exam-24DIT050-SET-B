const mongoose = require("mongoose");

const VALID_TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30"
];

const VALID_VISIT_TYPES = ["in-person", "video"];

// Validates POST /appointments input before any database query runs.
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    errors.push("Valid doctorId is required");
  }

  // Parse the date and compare by calendar day (UTC) so past dates are rejected.
  const parsedDate = date ? new Date(date) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    errors.push("Valid appointment date is required");
  } else {
    const appointmentDay = Date.UTC(
      parsedDate.getUTCFullYear(),
      parsedDate.getUTCMonth(),
      parsedDate.getUTCDate()
    );
    const now = new Date();
    const todayDay = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );

    if (appointmentDay < todayDay) {
      errors.push("Appointment date cannot be in the past");
    }
  }

  if (!timeSlot || !VALID_TIME_SLOTS.includes(timeSlot)) {
    errors.push("timeSlot must be one of the clinic slots (09:00 to 12:30)");
  }

  // Allow omission (schema defaults to in-person), but reject invalid values.
  if (visitType !== undefined && !VALID_VISIT_TYPES.includes(visitType)) {
    errors.push("visitType must be either in-person or video");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }

  return next();
};

module.exports = validateAppointment;

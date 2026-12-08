const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/v1/doctors
// Returns all doctors sorted alphabetically by name.
const getDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find().sort({ name: 1 });

  return res.status(200).json({
    success: true,
    data: doctors
  });
});

// PATCH /api/v1/doctors/:id
// Toggles a doctor's availability flag (doctor role only).
const toggleDoctorAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid doctor ID"
    });
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: "Doctor not found"
    });
  }

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  return res.status(200).json({
    success: true,
    data: doctor
  });
});

module.exports = { getDoctors, toggleDoctorAvailability };

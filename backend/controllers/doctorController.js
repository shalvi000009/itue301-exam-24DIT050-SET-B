const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const asyncHandler = require("../utils/asyncHandler");
const cache = require("../utils/cache");

const DOCTORS_CACHE_KEY = "doctors:all";

// GET /api/v1/doctors
// Returns all doctors sorted alphabetically by name, cached for 60 seconds.
const getDoctors = asyncHandler(async (req, res) => {
  const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);

  if (cachedDoctors !== undefined) {
    res.set("X-Cache", "HIT");
    return res.status(200).json({
      success: true,
      data: cachedDoctors
    });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();

  // Store result with 60s TTL; PATCH /:id also calls cache.del() for immediate invalidation.
  cache.set(DOCTORS_CACHE_KEY, doctors);
  res.set("X-Cache", "MISS");

  return res.status(200).json({
    success: true,
    data: doctors
  });
});

// PATCH /api/v1/doctors/:id
// Toggles a doctor's availability flag (doctor role only) and invalidates the doctors cache.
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

  // Invalidate cache after saving so the next GET /doctors reads fresh availability.
  cache.del(DOCTORS_CACHE_KEY);

  return res.status(200).json({
    success: true,
    data: doctor
  });
});

module.exports = { getDoctors, toggleDoctorAvailability };

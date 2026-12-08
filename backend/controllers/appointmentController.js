const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const appointmentEvents = require("../events/appointmentEvents");

// Strictly forward-only status transitions for clinic workflow.
const NEXT_STATUS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed"
};

// POST /api/v1/appointments
// Books a new appointment for the logged-in patient after checking availability and clashes.
const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // (a) Ensure the doctor exists and is currently available.
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({
      success: false,
      message: "Doctor not found or currently unavailable"
    });
  }

  // (b) Normalise the appointment date to midnight UTC.
  const parsedDate = new Date(date);
  const normalizedDate = new Date(
    Date.UTC(
      parsedDate.getUTCFullYear(),
      parsedDate.getUTCMonth(),
      parsedDate.getUTCDate()
    )
  );

  // (c) Reject if a non-cancelled appointment already holds this doctor, date, and slot.
  const existingAppointment = await Appointment.findOne({
    doctorId,
    date: normalizedDate,
    timeSlot,
    status: { $ne: "cancelled" }
  });

  if (existingAppointment) {
    return res.status(409).json({
      success: false,
      message: "Slot already booked"
    });
  }

  // (d) Compute consultation fee on the server (ignore any fee sent by the client).
  const resolvedVisitType = visitType || "in-person";
  let fee = doctor.consultationFee;
  if (resolvedVisitType === "video") {
    fee = Math.round(0.8 * fee);
  }

  // (e) Generate an appointment number: "MS" + timestamp + 3 random digits.
  const randomDigits = Math.floor(100 + Math.random() * 900);
  const appointmentNo = `MS${Date.now()}${randomDigits}`;

  // (f) Create and save the appointment linked to the authenticated patient.
  const appointment = await Appointment.create({
    appointmentNo,
    patientId: req.user.id,
    doctorId: doctor._id,
    date: normalizedDate,
    timeSlot,
    visitType: resolvedVisitType,
    fee,
    status: "booked"
  });

  await appointment.populate("doctorId", "name specialization");

  // Emit reminder event after saving, without awaiting the listener so 201 returns fast.
  appointmentEvents.emit("appointment-booked", {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date.toISOString().slice(0, 10),
    timeSlot: appointment.timeSlot
  });

  // (g) Return 201 with the saved appointment.
  return res.status(201).json({
    success: true,
    data: appointment
  });
});

// GET /api/v1/appointments/my
// Returns the authenticated patient's appointments, newest first, with doctor details.
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate("doctorId", "name specialization");

  return res.status(200).json({
    success: true,
    data: appointments
  });
});

// PATCH /api/v1/appointments/:id/cancel
// Lets the appointment owner cancel a booked appointment so the slot can be rebooked.
const cancelAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment ID"
    });
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: "Appointment not found"
    });
  }

  // Only the patient who booked the appointment may cancel it.
  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: you can only cancel your own appointment"
    });
  }

  if (appointment.status !== "booked") {
    return res.status(400).json({
      success: false,
      message: "Only booked appointments can be cancelled"
    });
  }

  appointment.status = "cancelled";
  await appointment.save();
  await appointment.populate("doctorId", "name specialization");

  return res.status(200).json({
    success: true,
    data: appointment
  });
});

// PATCH /api/v1/appointments/:id/status
// Advances an appointment strictly one step forward (doctor role only).
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment ID"
    });
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: "Appointment not found"
    });
  }

  // Completed and cancelled appointments are terminal states.
  const expectedNextStatus = NEXT_STATUS[appointment.status];
  if (!expectedNextStatus) {
    return res.status(400).json({
      success: false,
      message: `Cannot update status from ${appointment.status}`
    });
  }

  // Reject any attempt to skip ahead or move backward.
  const requestedStatus = req.body ? req.body.status : undefined;
  if (requestedStatus !== undefined && requestedStatus !== expectedNextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition from ${appointment.status} to ${requestedStatus}. Expected ${expectedNextStatus}`
    });
  }

  appointment.status = expectedNextStatus;
  await appointment.save();
  await appointment.populate([
    { path: "doctorId", select: "name specialization" },
    { path: "patientId", select: "name phone" }
  ]);

  return res.status(200).json({
    success: true,
    data: appointment
  });
});

// GET /api/v1/appointments/doctor/today
// Returns today's non-cancelled appointments (for the linked doctor, or all doctors if unlinked).
const getTodayDoctorQueue = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const endOfToday = new Date(startOfToday.getTime() + 86400000);

  const doctorUser = await User.findById(req.user.id).select("doctorProfile");
  const filter = {
    date: { $gte: startOfToday, $lt: endOfToday },
    status: { $ne: "cancelled" }
  };

  if (doctorUser && doctorUser.doctorProfile) {
    filter.doctorId = doctorUser.doctorProfile;
  }

  const appointments = await Appointment.find(filter)
    .sort({ timeSlot: 1, createdAt: 1 })
    .populate("doctorId", "name specialization")
    .populate("patientId", "name phone");

  return res.status(200).json({
    success: true,
    data: appointments
  });
});

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getTodayDoctorQueue
};

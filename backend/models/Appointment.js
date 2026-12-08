const mongoose = require("mongoose");

// Allowed fixed 30-minute clinic slots.
const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30"
];

// Schema for clinic appointments linking a patient and a doctor.
const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, "Appointment number is required"],
      unique: true
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient ID is required"]
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Doctor ID is required"]
    },
    date: {
      type: Date,
      required: [true, "Appointment date is required"]
    },
    timeSlot: {
      type: String,
      enum: TIME_SLOTS,
      required: [true, "Time slot is required"]
    },
    visitType: {
      type: String,
      enum: ["in-person", "video"],
      default: "in-person"
    },
    fee: {
      type: Number,
      min: [0, "Fee cannot be negative"]
    },
    status: {
      type: String,
      enum: ["booked", "checked-in", "in-consultation", "completed", "cancelled"],
      default: "booked"
    }
  },
  {
    timestamps: true,
    // Force exact collection name "Appointment" in MongoDB.
    collection: "Appointment"
  }
);

// Speed up slot clash checks for a doctor on a given date and time slot.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

// Speed up fetching a patient's appointments sorted newest first.
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model("Appointment", appointmentSchema, "Appointment");

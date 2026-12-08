const mongoose = require("mongoose");

// Schema for patients, doctors, and admins who log in to MediSlot.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      // Exclude password from normal queries unless explicitly selected.
      select: false
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      match: [/^[0-9]{10}$/, "Phone number must be exactly 10 digits"]
    },
    role: {
      type: String,
      enum: ["patient", "doctor", "admin"],
      default: "patient"
    },
    // Optional link to a Doctor profile; when null, a doctor account manages all doctors' queues.
    doctorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      default: null
    }
  },
  {
    timestamps: true,
    // Force exact collection name "User" in MongoDB.
    collection: "User"
  }
);

module.exports = mongoose.model("User", userSchema, "User");

// Load environment variables before connecting to MongoDB.
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("./config/db");
const Doctor = require("./models/Doctor");
const User = require("./models/User");

const doctorsData = [
  {
    name: "Dr. Priya Nair",
    specialization: "General Physician",
    consultationFee: 300,
    isAvailable: true
  },
  {
    name: "Dr. Rajesh Kulkarni",
    specialization: "Dermatology",
    consultationFee: 500,
    isAvailable: true
  },
  {
    name: "Dr. Ananya Deshmukh",
    specialization: "Pediatrics",
    consultationFee: 800,
    isAvailable: false
  },
  {
    name: "Dr. Vikramaditya Rao",
    specialization: "Cardiology",
    consultationFee: 1200,
    isAvailable: true
  }
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Clear existing doctors and insert the 4 standard doctors.
    await Doctor.deleteMany({});
    const createdDoctors = await Doctor.insertMany(doctorsData);
    console.log(`Seeded ${createdDoctors.length} doctors:`);
    createdDoctors.forEach((doc) => {
      console.log(
        ` - ${doc.name} (${doc.specialization}) | Fee: ${doc.consultationFee} | Available: ${doc.isAvailable}`
      );
    });

    // Hash default passwords with 10 salt rounds so login works with bcrypt.compare.
    const doctorPasswordHash = await bcrypt.hash("Doctor@123", 10);
    const patientPasswordHash = await bcrypt.hash("Patient@123", 10);

    // Upsert the doctor login account so running seed twice stays idempotent.
    const doctorUser = await User.findOneAndUpdate(
      { email: "doctor@medislot.com" },
      {
        $set: {
          name: "Dr. Aarav Sharma",
          email: "doctor@medislot.com",
          password: doctorPasswordHash,
          phone: "9999999999",
          role: "doctor",
          // Leave doctorProfile null so doctor@medislot.com can view today's queue for all clinic doctors.
          doctorProfile: null
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    console.log(`Upserted user: ${doctorUser.email} (role: ${doctorUser.role})`);

    // Upsert the test patient account.
    const patientUser = await User.findOneAndUpdate(
      { email: "patient@medislot.com" },
      {
        $set: {
          name: "Rohan Mehta",
          email: "patient@medislot.com",
          password: patientPasswordHash,
          phone: "9876543210",
          role: "patient"
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    console.log(`Upserted user: ${patientUser.email} (role: ${patientUser.role})`);

    await mongoose.connection.close();
    console.log("Seeding complete.");
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();

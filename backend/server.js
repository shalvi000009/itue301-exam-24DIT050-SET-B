// Load environment variables from backend/.env before reading process.env.
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const requestLogger = require("./middleware/requestLogger");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

// Connect to MongoDB when the server starts.
connectDB();

// Register background event listeners once on startup.
require("./listeners/reminderListener");

const app = express();

// 1. Log every incoming request and its response time.
app.use(requestLogger);

// 2. Enable Cross-Origin Resource Sharing and parse incoming JSON bodies.
app.use(cors());
app.use(express.json());

// 3. API routes.
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: "ok" }
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

// 4. Handle unknown routes and centralize errors last.
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`MediSlot backend running on port ${PORT}`);
});

// Load environment variables from backend/.env before reading process.env.
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

// Connect to MongoDB when the server starts.
connectDB();

const app = express();

// Enable Cross-Origin Resource Sharing and parse incoming JSON bodies.
app.use(cors());
app.use(express.json());

// Basic health check endpoint to verify the API server is running.
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: "ok" }
  });
});

// Feature routes will be mounted here in later phases.

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`MediSlot backend running on port ${PORT}`);
});

const bcrypt = require("bcrypt");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const signToken = require("../utils/token");

// POST /api/v1/auth/register
// Registers a new patient account and hashes the password with bcrypt.
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body || {};

  if (!name || !email || !phone || !password) {
    return res.status(400).json({
      success: false,
      message: "Name, email, phone, and password are required"
    });
  }

  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters"
    });
  }

  // Validate phone format early before hashing the password.
  if (!/^[0-9]{10}$/.test(String(phone))) {
    return res.status(400).json({
      success: false,
      message: "Phone number must be exactly 10 digits"
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // Always force role to "patient" and ignore any role sent in req.body.
  const user = await User.create({
    name,
    email,
    phone,
    password: hashedPassword,
    role: "patient"
  });

  // Never include the password hash in the response.
  return res.status(201).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt
    }
  });
});

// POST /api/v1/auth/login
// Verifies credentials and returns a 1-hour JWT plus basic user details.
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required"
    });
  }

  // Explicitly select password because User schema sets select: false.
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials"
    });
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password);
  if (!isPasswordMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials"
    });
  }

  const token = signToken(user);

  return res.status(200).json({
    success: true,
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }
  });
});

module.exports = { register, login };

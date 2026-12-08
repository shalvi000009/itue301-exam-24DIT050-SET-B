const jwt = require("jsonwebtoken");

// Signs a JWT containing the user's id and role, expiring in 1 hour.
const signToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

module.exports = signToken;

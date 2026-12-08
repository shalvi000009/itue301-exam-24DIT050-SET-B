// Handles unknown routes with a consistent 404 JSON response.
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`
  });
};

// Central error handler that maps Mongoose/request errors to clean JSON replies.
const errorHandler = (err, req, res, next) => {
  // Handle invalid JSON syntax in the request body.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload"
    });
  }

  // Handle Mongoose schema validation errors.
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.join(", "),
      errors: messages
    });
  }

  // Handle MongoDB duplicate key errors (code 11000).
  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || err.keyPattern || {})[0];
    if (duplicateField === "email") {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }
    const label = duplicateField || "Value";
    return res.status(409).json({
      success: false,
      message: `${label} already exists`
    });
  }

  // Handle invalid ObjectId or type casting errors.
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || "ID"} format`
    });
  }

  // Log unexpected server errors internally without exposing stack traces.
  console.error("Unhandled error:", err.message);
  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

module.exports = { notFound, errorHandler };

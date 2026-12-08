// Restricts a route to users whose role matches one of the allowed roles.
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you do not have permission for this action"
      });
    }

    return next();
  };
};

module.exports = authorize;

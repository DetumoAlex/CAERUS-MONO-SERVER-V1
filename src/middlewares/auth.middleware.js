// Import required libraries and services
const jwt = require("jsonwebtoken");
const { getSessionById } = require("../services/session.service");

/**
 * Authentication middleware for protecting private routes.
 * Validates JWT in the Authorization header and ensures
 * the associated session is active and valid.
 *
 * @param {Object} req - Express request object.
 * @param {Object} res - Express response object.
 * @param {Function} next - Callback to pass control to the next middleware.
 */
const authMiddleware = async (req, res, next) => {
  try {
    // Extract the token from the 'Authorization' header
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace("Bearer ", "");

    // If no token is found, deny access
    if (!token) {
      return res
        .status(401)
        .json({ status: 401, message: "No token, authorization denied." });
    }

    // Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // If the token carries a sessionId (sid), check if that session is active
    if (decoded.sid) {
      const session = await getSessionById(decoded.sid);
      if (!session) {
        return res
          .status(401)
          .json({ status: 401, message: "Session expired or invalid." });
      }

      // Attach session info to the request for downstream access
      req.session = session;
    }

    // Attach user info from token to request object
    req.user = decoded;

    // Proceed to the next middleware or controller
    next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);
    res.status(401).json({ status: 401, message: "Unauthorized access." });
  }
};

const authorizeAdmin = (req, res, next) => {
  console.log("authorizeAdmin →", req.user);

  if (req.user.role !== "admin" || !req.user.isVerified) {
    return res
      .status(403)
      .json({ status: 403, message: "Access denied. Admins only." });
  }
  next();
};

// Export the middleware function for use in protected routes
module.exports = { authMiddleware, authorizeAdmin };

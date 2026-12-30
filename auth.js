const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protects private routes by verifying the JWT Bearer token in the Authorization header.
 * Attaches `req.userId` and `req.user` for downstream controllers.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized. Missing or malformed Bearer token.',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        error: 'Server configuration error: JWT_SECRET is not set.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized. User associated with this token no longer exists.',
      });
    }

    req.userId = user._id;
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token has expired. Please log in again.',
      });
    }

    return res.status(401).json({
      success: false,
      error: 'Not authorized. Invalid token.',
    });
  }
};

module.exports = { protect };
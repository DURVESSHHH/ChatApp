const jwt = require('jsonwebtoken');

/**
 * Verifies the JWT stored in the httpOnly cookie set at login.
 * Used to protect HTTP routes (e.g. GET /api/messages).
 */
function requireAuth(req, res, next) {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, username }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Same verification logic, exposed separately so the Socket.io
 * handshake middleware can reuse it without an Express req/res.
 */
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET); // throws if invalid
}

module.exports = { requireAuth, verifyToken };

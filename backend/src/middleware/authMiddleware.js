const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ message: 'Not authorized, token required' });
  }

  const token = match[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, invalid token' });
  }

  if (typeof decoded !== 'object' || typeof decoded.id !== 'string') {
    return res.status(401).json({ message: 'Not authorized, invalid token' });
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user || user.isActive === false) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  req.user = user;
  return next();
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  return res.status(403).json({ message: 'Admin access required' });
};

module.exports = { protect, adminOnly };

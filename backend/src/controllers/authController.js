const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password
  ) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (
    !user ||
    user.isActive === false ||
    !(await user.matchPassword(password))
  ) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  return res.json({
    _id: user._id,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl || '',
    favorites: (user.favorites || []).map((favorite) => favorite.toString()),
    token: generateToken(user._id),
  });
};

const getMe = (req, res) => res.json(req.user);

module.exports = { login, getMe };

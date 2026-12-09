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
    token: generateToken(user._id),
  });
};

const register = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const user = await User.create({
      email: normalizedEmail,
      password,
      role: 'user',
      isActive: true,
    });

    return res.status(201).json({
      _id: user._id,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    console.error('Registration failed:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const getMe = (req, res) => res.json(req.user);

module.exports = { login, register, getMe };

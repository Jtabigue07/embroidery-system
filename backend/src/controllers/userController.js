const mongoose = require('mongoose');
const User = require('../models/User');
const Design = require('../models/Design');
const cloudinary = require('../config/cloudinary');
const uploadToCloudinary = require('../utils/uploadToCloudinary');

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const sendError = (res, error) => {
  if (error.code === 11000) {
    return res.status(400).json({ message: 'Email already exists' });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }

  console.error('User request failed:', error);
  return res.status(500).json({ message: 'Internal server error' });
};

const validateUserId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid user id');
  }
};

const validateDesignId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid design id');
  }
};

const isCurrentUser = (req, id) =>
  req.user._id.toString() === id || req.user._id.equals(id);

const cleanupAvatarImage = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    if (!result || !['ok', 'not found'].includes(result.result)) {
      console.error('Cloudinary did not confirm avatar deletion:', result);
    }
  } catch (error) {
    console.error('Failed to delete previous Cloudinary avatar:', error);
  }
};

const toggleFavorite = async (req, res) => {
  try {
    validateDesignId(req.params.designId);

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const design = await Design.findById(req.params.designId);
    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }

    user.favorites = user.favorites || [];
    const favorites = user.favorites;
    const favoriteIndex = favorites.findIndex((favorite) =>
      favorite.equals(design._id)
    );

    if (favoriteIndex === -1) {
      user.favorites.push(design._id);
    } else {
      user.favorites.splice(favoriteIndex, 1);
    }

    await user.save();
    return res.json({
      favorites: user.favorites.map((favorite) => favorite.toString()),
    });
  } catch (error) {
    return sendError(res, error);
  }
};

const updateMyAvatar = async (req, res) => {
  let uploadedImage;

  try {
    if (!req.file) {
      throw createHttpError(400, 'Avatar image is required');
    }

    const currentUser = await User.findById(req.user._id).select(
      'avatarPublicId'
    );
    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    uploadedImage = await uploadToCloudinary(
      req.file.buffer,
      'embroidery-avatars'
    );
    if (!uploadedImage.secure_url || !uploadedImage.public_id) {
      throw new Error('Cloudinary upload result is missing avatar identifiers');
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        avatarUrl: uploadedImage.secure_url,
        avatarPublicId: uploadedImage.public_id,
      },
      { new: true, runValidators: true }
    ).select('_id email role isActive avatarUrl');

    if (!updatedUser) {
      await cleanupAvatarImage(uploadedImage.public_id);
      return res.status(404).json({ message: 'User not found' });
    }

    if (
      currentUser.avatarPublicId &&
      currentUser.avatarPublicId !== uploadedImage.public_id
    ) {
      await cleanupAvatarImage(currentUser.avatarPublicId);
    }

    return res.json({
      _id: updatedUser._id,
      email: updatedUser.email,
      role: updatedUser.role,
      isActive: updatedUser.isActive,
      avatarUrl: updatedUser.avatarUrl,
    });
  } catch (error) {
    if (uploadedImage && uploadedImage.public_id) {
      await cleanupAvatarImage(uploadedImage.public_id);
    }
    return sendError(res, error);
  }
};

const uploadAvatar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file.' });
  }

  try {
    const uploadedImage = await uploadToCloudinary(req.file.buffer);
    const avatarUrl = uploadedImage.secure_url || uploadedImage.url;

    if (!avatarUrl) {
      throw new Error('Cloudinary returned no avatar URL');
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl },
      { new: true }
    ).select('-password');

    if (!user) {
      throw new Error('Authenticated user could not be found');
    }

    return res.status(200).json({ avatarUrl, user });
  } catch (error) {
    console.error('Unable to update avatar:', error);
    return res.status(500).json({ message: 'Unable to update avatar.' });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.json(users);
  } catch (error) {
    return sendError(res, error);
  }
};

const createUser = async (req, res) => {
  try {
    const body = req.body || {};
    const { email, password } = body;
    const role = body.role === undefined ? 'user' : body.role;

    if (
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      throw createHttpError(400, 'Email and password are required');
    }

    if (!['admin', 'user'].includes(role)) {
      throw createHttpError(400, 'Role must be "admin" or "user"');
    }

    if (password.length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail }).select(
      '-password'
    );
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const user = await User.create({
      email: normalizedEmail,
      password,
      role,
      isActive: true,
    });
    const safeUser = await User.findById(user._id).select('-password');

    if (!safeUser) {
      throw new Error('Created user could not be retrieved');
    }

    return res.status(201).json(safeUser);
  } catch (error) {
    return sendError(res, error);
  }
};

const updateUserStatus = async (req, res) => {
  try {
    validateUserId(req.params.id);

    const { isActive } = req.body || {};
    if (typeof isActive !== 'boolean') {
      throw createHttpError(400, 'isActive must be a Boolean');
    }

    if (!isActive && isCurrentUser(req, req.params.id)) {
      throw createHttpError(400, 'Cannot deactivate your own account');
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isActive = isActive;
    await user.save();

    const updatedUser = await User.findById(req.params.id).select('-password');
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json(updatedUser);
  } catch (error) {
    return sendError(res, error);
  }
};

const resetUserPassword = async (req, res) => {
  try {
    validateUserId(req.params.id);

    const { newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || !newPassword) {
      throw createHttpError(400, 'newPassword is required');
    }
    if (newPassword.length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters');
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.password = newPassword;
    await user.save();

    return res.json({ message: 'Password reset successfully' });
  } catch (error) {
    return sendError(res, error);
  }
};

const updateUserRole = async (req, res) => {
  try {
    validateUserId(req.params.id);

    const { role } = req.body || {};
    if (!['admin', 'user'].includes(role)) {
      throw createHttpError(400, 'Role must be "admin" or "user"');
    }

    if (isCurrentUser(req, req.params.id)) {
      throw createHttpError(400, 'Cannot change your own role');
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.role = role;
    await user.save();

    const updatedUser = await User.findById(req.params.id).select('-password');
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json(updatedUser);
  } catch (error) {
    return sendError(res, error);
  }
};

const deleteUser = async (req, res) => {
  try {
    validateUserId(req.params.id);

    if (isCurrentUser(req, req.params.id)) {
      throw createHttpError(400, 'Cannot delete your own account');
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.deleteOne();
    return res.json({ message: 'User deleted' });
  } catch (error) {
    return sendError(res, error);
  }
};

module.exports = {
  toggleFavorite,
  updateMyAvatar,
  uploadAvatar,
  getUsers,
  createUser,
  updateUserStatus,
  resetUserPassword,
  updateUserRole,
  deleteUser,
};

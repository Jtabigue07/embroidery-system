const express = require('express');
const {
  adminOnly,
  protect,
} = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const {
  toggleFavorite,
  updateMyAvatar,
  uploadAvatar,
  getUsers,
  createUser,
  updateUserStatus,
  resetUserPassword,
  updateUserRole,
  deleteUser,
} = require('../controllers/userController');

const router = express.Router();

router.post('/favorites/:designId', protect, toggleFavorite);
// Keep self-service avatar updates ahead of the admin-only middleware below.
router.patch(
  '/me/avatar',
  protect,
  upload.single('avatar'),
  updateMyAvatar
);
router.put('/me/avatar', protect, upload.single('avatar'), uploadAvatar);

router.use(protect, adminOnly);

router.get('/', getUsers);
router.post('/', createUser);
router.patch('/:id/status', updateUserStatus);
router.patch('/:id/password', resetUserPassword);
router.patch('/:id/role', updateUserRole);
router.delete('/:id', deleteUser);

router.use((error, req, res, next) => {
  if (
    error.code === 'LIMIT_FILE_SIZE' ||
    error.code === 'INVALID_IMAGE_TYPE' ||
    error.code === 'LIMIT_UNEXPECTED_FILE'
  ) {
    return res.status(400).json({ message: error.message });
  }

  console.error('User avatar upload failed:', error);
  return res.status(500).json({ message: 'Internal server error' });
});

module.exports = router;

const express = require('express');
const {
  adminOnly,
  protect,
} = require('../middleware/authMiddleware');
const {
  toggleFavorite,
  getUsers,
  createUser,
  updateUserStatus,
  resetUserPassword,
  updateUserRole,
  deleteUser,
} = require('../controllers/userController');

const router = express.Router();

router.post('/favorites/:designId', protect, toggleFavorite);

router.use(protect, adminOnly);

router.get('/', getUsers);
router.post('/', createUser);
router.patch('/:id/status', updateUserStatus);
router.patch('/:id/password', resetUserPassword);
router.patch('/:id/role', updateUserRole);
router.delete('/:id', deleteUser);

module.exports = router;

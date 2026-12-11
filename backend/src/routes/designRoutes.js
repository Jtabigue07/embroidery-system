const express = require('express');
const {
  adminOnly,
  optionalAuth,
  protect,
} = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const {
  createDesign,
  getDesigns,
  getDesignById,
  updateDesign,
  deleteDesign,
} = require('../controllers/designController');

const router = express.Router();

router.get('/', optionalAuth, getDesigns);
router.get('/:id', optionalAuth, getDesignById);

router.use(protect);

router.post('/', adminOnly, upload.single('image'), createDesign);
router.put('/:id', adminOnly, upload.single('image'), updateDesign);
router.delete('/:id', adminOnly, deleteDesign);

router.use((error, req, res, next) => {
  if (
    error.code === 'LIMIT_FILE_SIZE' ||
    error.code === 'INVALID_IMAGE_TYPE' ||
    error.code === 'LIMIT_UNEXPECTED_FILE'
  ) {
    return res.status(400).json({ message: error.message });
  }

  console.error('Design upload failed:', error);
  return res.status(500).json({ message: 'Internal server error' });
});

module.exports = router;

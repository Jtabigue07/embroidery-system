const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      return callback(null, true);
    }

    const error = new Error('Only image files are allowed');
    error.code = 'INVALID_IMAGE_TYPE';
    return callback(error);
  },
});

module.exports = { upload };

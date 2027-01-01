const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (
      ['image', 'avatar'].includes(file.fieldname) &&
      file.mimetype &&
      file.mimetype.startsWith('image/')
    ) {
      return callback(null, true);
    }

    if (
      file.fieldname === 'dstFile' &&
      typeof file.originalname === 'string' &&
      file.originalname.toLowerCase().endsWith('.dst')
    ) {
      return callback(null, true);
    }

    const isDstField = file.fieldname === 'dstFile';
    const error = new Error(
      isDstField ? 'Only .dst files are allowed' : 'Only image files are allowed'
    );
    error.code = isDstField ? 'INVALID_DST_TYPE' : 'INVALID_IMAGE_TYPE';
    return callback(error);
  },
});

module.exports = { upload };

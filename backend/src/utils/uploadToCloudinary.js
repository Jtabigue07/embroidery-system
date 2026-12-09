const cloudinary = require('../config/cloudinary');

const uploadToCloudinary = (fileBuffer, folder = 'embroidery-designs') =>
  new Promise((resolve, reject) => {
    if (!Buffer.isBuffer(fileBuffer)) {
      reject(new TypeError('fileBuffer must be a Buffer'));
      return;
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result) {
          reject(new Error('Cloudinary returned no upload result'));
          return;
        }

        resolve(result);
      }
    );

    uploadStream.end(fileBuffer);
  });

module.exports = uploadToCloudinary;

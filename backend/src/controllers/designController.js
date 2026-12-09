const mongoose = require('mongoose');
const cloudinary = require('../config/cloudinary');
const Design = require('../models/Design');
const uploadToCloudinary = require('../utils/uploadToCloudinary');

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parseColorGuide = (value) => {
  let colorGuide = value;

  if (typeof colorGuide === 'string') {
    try {
      colorGuide = JSON.parse(colorGuide);
    } catch (error) {
      throw createHttpError(400, 'colorGuide must contain valid JSON');
    }
  }

  if (!Array.isArray(colorGuide)) {
    throw createHttpError(400, 'colorGuide must be an array');
  }

  for (const color of colorGuide) {
    if (
      !color ||
      typeof color !== 'object' ||
      typeof color.colorName !== 'string' ||
      !color.colorName.trim() ||
      typeof color.code !== 'string' ||
      !color.code.trim()
    ) {
      throw createHttpError(
        400,
        'Each colorGuide entry must include colorName and code'
      );
    }
  }

  return colorGuide;
};

const sendError = (res, error) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({ message: error.message });
  }

  if (
    error.name === 'ValidationError' ||
    error.name === 'CastError' ||
    error.code === 11000
  ) {
    return res.status(400).json({ message: error.message });
  }

  console.error('Design request failed:', error);
  return res.status(500).json({ message: 'Internal server error' });
};

const destroyCloudinaryImage = async (publicId) => {
  const result = await cloudinary.uploader.destroy(publicId);

  if (!result || !['ok', 'not found'].includes(result.result)) {
    throw new Error('Cloudinary did not confirm image deletion');
  }
};

const cleanupUploadedImage = async (publicId) => {
  try {
    await destroyCloudinaryImage(publicId);
  } catch (error) {
    console.error('Failed to clean up Cloudinary image:', error);
  }
};

const isValidDesignId = (id) => mongoose.isValidObjectId(id);

const createDesign = async (req, res) => {
  let uploadedImage;

  try {
    if (!req.file) {
      throw createHttpError(400, 'An image file is required');
    }

    const body = req.body || {};
    const designData = {
      title: body.title,
      stitchCount: body.stitchCount,
      width: body.width,
      height: body.height,
      createdBy: req.user._id,
    };

    if (hasOwn(body, 'colorGuide')) {
      designData.colorGuide = parseColorGuide(body.colorGuide);
    }
    if (hasOwn(body, 'notes')) {
      designData.notes = body.notes;
    }

    uploadedImage = await uploadToCloudinary(req.file.buffer);
    if (!uploadedImage.secure_url || !uploadedImage.public_id) {
      throw new Error('Cloudinary upload result is missing image identifiers');
    }

    designData.imageUrl = uploadedImage.secure_url;
    designData.imagePublicId = uploadedImage.public_id;

    try {
      const design = await Design.create(designData);
      return res.status(201).json(design);
    } catch (error) {
      await cleanupUploadedImage(uploadedImage.public_id);
      throw error;
    }
  } catch (error) {
    return sendError(res, error);
  }
};

const getDesigns = async (req, res) => {
  try {
    const filter = {};
    const { search, color, sort } = req.query;

    if (search !== undefined) {
      if (typeof search !== 'string') {
        throw createHttpError(400, 'search must be a string');
      }

      const trimmedSearch = search.trim();
      if (trimmedSearch) {
        const escapedSearch = trimmedSearch.replace(
          /[.*+?^${}()|[\]\\]/g,
          '\\$&'
        );
        const searchConditions = [
          { title: { $regex: escapedSearch, $options: 'i' } },
        ];
        const numericSearch = Number(trimmedSearch);

        if (Number.isFinite(numericSearch)) {
          searchConditions.push({ stitchCount: numericSearch });
        }

        filter.$or = searchConditions;
      }
    }

    if (color !== undefined) {
      if (typeof color !== 'string') {
        throw createHttpError(400, 'color must be a string');
      }

      const trimmedColor = color.trim();
      if (trimmedColor) {
        const escapedColor = trimmedColor.replace(
          /[.*+?^${}()|[\]\\]/g,
          '\\$&'
        );
        filter.colorGuide = {
          $elemMatch: {
            $or: [
              { colorName: { $regex: escapedColor, $options: 'i' } },
              { code: { $regex: escapedColor, $options: 'i' } },
            ],
          },
        };
      }
    }

    if (sort !== undefined && sort !== '' && !['asc', 'desc'].includes(sort)) {
      throw createHttpError(400, 'sort must be either "asc" or "desc"');
    }

    const sortOrder =
      sort === 'asc' || sort === 'desc'
        ? { stitchCount: sort === 'asc' ? 1 : -1 }
        : { createdAt: -1 };

    const designs = await Design.find(filter).sort(sortOrder);
    return res.json(designs);
  } catch (error) {
    return sendError(res, error);
  }
};

const getDesignById = async (req, res) => {
  try {
    if (!isValidDesignId(req.params.id)) {
      throw createHttpError(400, 'Invalid design id');
    }

    const design = await Design.findById(req.params.id);
    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }

    return res.json(design);
  } catch (error) {
    return sendError(res, error);
  }
};

const updateDesign = async (req, res) => {
  let uploadedImage;
  let design;

  try {
    if (!isValidDesignId(req.params.id)) {
      throw createHttpError(400, 'Invalid design id');
    }

    design = await Design.findById(req.params.id);
    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }

    const body = req.body || {};
    const fields = ['title', 'stitchCount', 'width', 'height', 'notes'];

    for (const field of fields) {
      if (hasOwn(body, field)) {
        design[field] = body[field];
      }
    }
    if (hasOwn(body, 'colorGuide')) {
      design.colorGuide = parseColorGuide(body.colorGuide);
    }

    const previousImagePublicId = design.imagePublicId;
    if (req.file) {
      uploadedImage = await uploadToCloudinary(req.file.buffer);
      if (!uploadedImage.secure_url || !uploadedImage.public_id) {
        throw new Error('Cloudinary upload result is missing image identifiers');
      }

      design.imageUrl = uploadedImage.secure_url;
      design.imagePublicId = uploadedImage.public_id;
    }

    try {
      await design.save();
    } catch (error) {
      if (uploadedImage && uploadedImage.public_id) {
        await cleanupUploadedImage(uploadedImage.public_id);
      }
      throw error;
    }

    if (uploadedImage) {
      try {
        await destroyCloudinaryImage(previousImagePublicId);
      } catch (error) {
        console.error('Design updated, but old Cloudinary image cleanup failed:', error);
        return res.status(500).json({
          message: 'Design updated, but the previous image could not be deleted',
        });
      }
    }

    return res.json(design);
  } catch (error) {
    return sendError(res, error);
  }
};

const deleteDesign = async (req, res) => {
  try {
    if (!isValidDesignId(req.params.id)) {
      throw createHttpError(400, 'Invalid design id');
    }

    const design = await Design.findById(req.params.id);
    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }

    await destroyCloudinaryImage(design.imagePublicId);

    const deletedDesign = await Design.findByIdAndDelete(req.params.id);
    if (!deletedDesign) {
      return res.status(404).json({ message: 'Design not found' });
    }

    return res.json({ message: 'Design deleted' });
  } catch (error) {
    return sendError(res, error);
  }
};

module.exports = {
  createDesign,
  getDesigns,
  getDesignById,
  updateDesign,
  deleteDesign,
};

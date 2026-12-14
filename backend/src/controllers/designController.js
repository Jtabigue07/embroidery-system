const mongoose = require('mongoose');
const axios = require('axios');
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

const parseDstFile = async (file) => {
  const parserUrl = process.env.DST_PARSER_URL;
  if (!parserUrl) {
    throw createHttpError(503, 'DST parser URL is not configured');
  }

  const formData = new FormData();
  formData.append(
    'file',
    new Blob([file.buffer], {
      type: file.mimetype || 'application/octet-stream',
    }),
    file.originalname || 'design.dst'
  );

  try {
    const response = await axios.post(parserUrl, formData, {
      headers: {
        Accept: 'application/json',
      },
      timeout: 60000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    if (!response.data || response.data.success !== true) {
      throw createHttpError(
        502,
        response.data?.error || 'DST parser returned an invalid response'
      );
    }

    return response.data;
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }

    console.error('DST parser request failed:', error.message);
    const parserMessage = error.response?.data?.error;
    throw createHttpError(
      502,
      typeof parserMessage === 'string'
        ? parserMessage
        : 'Unable to parse the DST file'
    );
  }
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
      !color.code.trim() ||
      typeof color.hexCode !== 'string' ||
      !/^#[0-9a-f]{6}$/i.test(color.hexCode.trim())
    ) {
      throw createHttpError(
        400,
        'Each colorGuide entry must include colorName, code, and a valid six-digit hexCode'
      );
    }

    color.hexCode = color.hexCode.trim().toUpperCase();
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

const parsePositiveIntegerQuery = (value, defaultValue, name) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw createHttpError(400, `${name} must be a positive integer`);
  }

  const parsedValue = Number(value);
  if (!Number.isSafeInteger(parsedValue) || parsedValue < 1) {
    throw createHttpError(400, `${name} must be a positive integer`);
  }

  return parsedValue;
};

const createDesign = async (req, res) => {
  let uploadedImage;

  try {
    const imageFile = req.files?.image?.[0];
    const dstFile = req.files?.dstFile?.[0];

    if (!imageFile) {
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

    if (dstFile) {
      designData.dstData = await parseDstFile(dstFile);
      designData.hasDst = true;
    }

    uploadedImage = await uploadToCloudinary(imageFile.buffer);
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
    const query = {};
    const { search, color, sort } = req.query;
    const page = parsePositiveIntegerQuery(req.query.page, 1, 'page');
    const limit = parsePositiveIntegerQuery(req.query.limit, 10, 'limit');
    const skip = (page - 1) * limit;

    if (!Number.isSafeInteger(skip)) {
      throw createHttpError(400, 'page and limit result in an invalid offset');
    }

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

        query.$or = searchConditions;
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
        query.colorGuide = {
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

    const [results, totalDesigns] = await Promise.all([
      Design.find(query).sort(sortOrder).skip(skip).limit(limit),
      Design.countDocuments(query),
    ]);
    const designs = req.user
      ? results
      : results.map((design) => ({
          _id: design._id,
          imageUrl: design.imageUrl,
        }));

    return res.json({
      designs,
      page,
      totalPages: Math.ceil(totalDesigns / limit),
      totalDesigns,
    });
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

    if (!req.user) {
      return res.json({
        _id: design._id,
        imageUrl: design.imageUrl,
      });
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

    const dstFile = req.files?.dstFile?.[0];
    if (dstFile) {
      design.dstData = await parseDstFile(dstFile);
      design.hasDst = true;
    }

    const previousImagePublicId = design.imagePublicId;
    const imageFile = req.files?.image?.[0];
    if (imageFile) {
      uploadedImage = await uploadToCloudinary(imageFile.buffer);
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

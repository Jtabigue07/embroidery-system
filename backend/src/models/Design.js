const mongoose = require('mongoose');

const colorGuideSchema = new mongoose.Schema(
  {
    colorName: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
    },
    hexCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      validate: {
        validator: (hexCode) => /^#[0-9A-F]{6}$/.test(hexCode),
        message: 'hexCode must be a valid six-digit HEX color',
      },
    },
  },
  { _id: false }
);

const designSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    stitchCount: {
      type: Number,
      required: true,
    },
    width: {
      type: Number,
      required: true,
    },
    height: {
      type: Number,
      required: true,
    },
    colorGuide: {
      type: [colorGuideSchema],
      default: [],
    },
    imageUrl: {
      type: String,
      required: true,
    },
    imagePublicId: {
      type: String,
      required: true,
    },
    dstData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    hasDst: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Design', designSchema);

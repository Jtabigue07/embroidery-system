const express = require('express');
const cloudinary = require('../config/cloudinary');
const { adminOnly, protect } = require('../middleware/authMiddleware');

const router = express.Router();

const getErrorDetails = (error) => ({
  message:
    error && typeof error.message === 'string'
      ? error.message
      : 'Cloudinary diagnostic check failed',
  ...(error && error.http_code ? { http_code: error.http_code } : {}),
});

const runCheck = async (callback) => {
  try {
    return { ok: true, result: await callback() };
  } catch (error) {
    return { ok: false, error: getErrorDetails(error) };
  }
};

router.get('/cloudinary', protect, adminOnly, async (req, res) => {
  const [ping, resources, presets] = await Promise.all([
    runCheck(() => cloudinary.api.ping()),
    runCheck(() => cloudinary.api.resources({ max_results: 1 })),
    runCheck(() => cloudinary.api.upload_presets({ max_results: 100 })),
  ]);

  return res.json({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || null,
    ping: ping.ok
      ? { status: 'success', result: ping.result }
      : { status: 'error', error: ping.error },
    resources: resources.ok
      ? {
          status: 'success',
          total_count: resources.result.total_count,
          results: (resources.result.resources || []).map((resource) => ({
            public_id: resource.public_id,
            resource_type: resource.resource_type,
            format: resource.format,
          })),
        }
      : { status: 'error', error: resources.error },
    upload_presets: presets.ok
      ? {
          status: 'success',
          results: (presets.result.upload_presets || []).map((preset) => ({
            name: preset.name,
            unsigned: preset.unsigned,
            folder: preset.folder || null,
          })),
        }
      : { status: 'error', error: presets.error },
  });
});

module.exports = router;

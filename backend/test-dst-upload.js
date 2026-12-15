const axios = require('axios');
const FormData = require('form-data');
const fs = require('node:fs');
const path = require('node:path');

const backendUrl = (process.env.BACKEND_URL || 'http://localhost:5000').replace(
  /\/+$/,
  ''
);
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const imagePath = path.resolve(
  __dirname,
  '../frontend/assets/favicon.png'
);
const dstPath = path.resolve(__dirname, '../dst-parser/R0073 SS.DST');

const summarizeResponse = (body) => {
  if (!body || typeof body !== 'object' || !body.dstData) {
    return body;
  }

  const dstData = { ...body.dstData };
  if (Array.isArray(dstData.stitches)) {
    dstData.stitches = {
      count: dstData.stitches.length,
      sample: dstData.stitches.slice(0, 3),
    };
  }
  if (Array.isArray(dstData.colorBlocks)) {
    dstData.colorBlocks = dstData.colorBlocks.map((block, index) => ({
      color: index + 1,
      stitchCount: block.length,
    }));
  }

  return { ...body, dstData };
};

const run = async () => {
  if (!adminEmail || !adminPassword) {
    throw new Error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment before running this test.'
    );
  }
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Test image not found: ${imagePath}`);
  }
  if (!fs.existsSync(dstPath)) {
    throw new Error(`DST test file not found: ${dstPath}`);
  }

  const loginResponse = await axios.post(
    `${backendUrl}/api/auth/login`,
    { email: adminEmail, password: adminPassword },
    { timeout: 30000 }
  );
  const token = loginResponse.data?.token;
  if (!token) {
    throw new Error('Login succeeded but the response did not include a token.');
  }

  const form = new FormData();
  form.append('image', fs.createReadStream(imagePath), {
    filename: path.basename(imagePath),
    contentType: 'image/png',
  });
  form.append('dstFile', fs.createReadStream(dstPath), {
    filename: path.basename(dstPath),
    contentType: 'application/octet-stream',
  });
  form.append('title', 'Test DST Design');
  form.append('stitchCount', '30385');
  form.append('width', '127.4');
  form.append('height', '114.6');
  form.append('notes', 'Test DST upload');
  form.append(
    'colorGuide',
    JSON.stringify([
      { colorName: 'Green', code: '3045', hexCode: '#2E7D32' },
    ])
  );

  const response = await axios.post(`${backendUrl}/api/designs`, form, {
    headers: {
      ...form.getHeaders(),
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    maxBodyLength: Infinity,
    timeout: 120000,
  });

  console.log(`Response status: ${response.status}`);
  console.log('Response body:');
  console.log(
    JSON.stringify(
      process.argv.includes('--full')
        ? response.data
        : summarizeResponse(response.data),
      null,
      2
    )
  );
};

run().catch((error) => {
  console.error('DST upload test failed:');
  console.error(error instanceof Error ? error.stack : error);
  if (error.response) {
    console.error(`HTTP status: ${error.response.status}`);
    console.error('Response body:');
    console.error(JSON.stringify(error.response.data, null, 2));
  }
  process.exitCode = 1;
});

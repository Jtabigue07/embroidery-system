const axios = require('axios');
const FormData = require('form-data');
const fs = require('node:fs');
const path = require('node:path');

const API_URL = (
  process.env.BACKEND_API_URL ||
  'https://embroidery-system-delta.vercel.app/api'
).replace(/\/+$/, '');
const BACKEND_ROOT = API_URL.replace(/\/api$/i, '');
const DST_PARSER_URL =
  process.env.DST_PARSER_URL ||
  'https://embroidery-system-zlpa.vercel.app/parse-dst';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@embroidery.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DST_FILE_PATH = path.resolve(__dirname, '../dst-parser/R0073 SS.DST');
const PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=',
  'base64'
);

const client = axios.create({
  timeout: 60000,
  maxBodyLength: Infinity,
  maxContentLength: Infinity,
  validateStatus: () => true,
});

const redact = (value) => {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        /token|authorization|password|secret|api.?key|private.?key|credential|signature|cookie/i.test(
          key
        )
          ? '[REDACTED]'
          : redact(item),
      ])
    );
  }
  if (typeof value === 'string') {
    return value
      .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
      .replace(
        /([?&](?:X-Goog-Signature|signature|token|key|password)=)[^&\s]+/gi,
        '$1[REDACTED]'
      );
  }
  return value;
};

const printResult = ({ name, passed, status, summary, errorBody }) => {
  console.log(
    `${passed ? 'PASS' : 'FAIL'} ${name} | HTTP ${status ?? 'N/A'} | ${summary}`
  );
  if (!passed && errorBody !== undefined) {
    console.error('  Error response body:');
    console.error(JSON.stringify(redact(errorBody), null, 2));
  }
};

const runTest = async (name, test) => {
  try {
    const result = await test();
    printResult({ name, ...result });
    return result;
  } catch (error) {
    const response = error.response;
    const body = response?.data;
    printResult({
      name,
      passed: false,
      status: response?.status,
      summary: redact(error.message || 'Request failed'),
      errorBody: body === undefined ? error.message : body,
    });
    return { passed: false, status: response?.status, data: body };
  }
};

const failFromResponse = (response, reason) => ({
  passed: false,
  status: response.status,
  summary: reason,
  errorBody: response.data,
  data: response.data,
});

const responseSummary = (data) => {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const { message, success, _id, hasDst, dstData, designs, totalDesigns } =
      data;
    const summary = {};
    if (typeof message === 'string') summary.message = message;
    if (typeof success === 'boolean') summary.success = success;
    if (typeof _id === 'string') summary._id = _id;
    if (typeof hasDst === 'boolean') summary.hasDst = hasDst;
    if (Array.isArray(designs)) summary.designs = designs.length;
    if (Number.isFinite(totalDesigns)) summary.totalDesigns = totalDesigns;
    if (dstData && typeof dstData === 'object') {
      summary.dstData = {
        success: dstData.success,
        stitches: Array.isArray(dstData.stitches)
          ? dstData.stitches.length
          : dstData.stitches,
        colorBlocks: Array.isArray(dstData.colorBlocks)
          ? dstData.colorBlocks.length
          : dstData.colorBlocks,
      };
    }
    return JSON.stringify(summary);
  }
  if (Array.isArray(data)) return `array (${data.length} items)`;
  return JSON.stringify(data);
};

const main = async () => {
  let failures = 0;
  let token;
  let loginWasUnauthorized = false;

  const rootResult = await runTest('Root Health Check', async () => {
    const response = await client.get(`${BACKEND_ROOT}/`);
    const passed =
      response.status === 200 &&
      typeof response.data?.message === 'string';
    return passed
      ? {
          passed,
          status: response.status,
          summary: responseSummary(response.data),
        }
      : failFromResponse(response, 'Expected 200 and a message string');
  });
  if (!rootResult.passed) failures += 1;

  if (!ADMIN_PASSWORD) {
    const result = {
      passed: false,
      status: 'N/A',
      summary: 'Set ADMIN_PASSWORD to run authenticated API checks',
    };
    printResult({ name: 'Login Endpoint', ...result });
    failures += 1;
  } else {
    const loginResult = await runTest('Login Endpoint', async () => {
      const response = await client.post(`${API_URL}/auth/login`, {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      });
      const data = response.data;
      const passed =
        response.status === 200 &&
        typeof data?.token === 'string' &&
        typeof data?._id === 'string' &&
        typeof data?.email === 'string' &&
        typeof data?.role === 'string';
      if (passed) {
        token = data.token;
        return {
          passed,
          status: response.status,
          summary: JSON.stringify({
            _id: data._id,
            email: data.email,
            role: data.role,
            token: '[REDACTED]',
          }),
        };
      }
      loginWasUnauthorized = response.status === 401;
      return failFromResponse(
        response,
        'Expected 200 with token, _id, email, and role'
      );
    });
    if (!loginResult.passed) failures += 1;
  }

  if (token) {
    const designsResult = await runTest('Get All Designs', async () => {
      const response = await client.get(`${API_URL}/designs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = response.data;
      const designs = Array.isArray(data) ? data : data?.designs;
      const passed = response.status === 200 && Array.isArray(designs);
      return passed
        ? {
            passed,
            status: response.status,
            summary: `designs: ${designs.length}`,
          }
        : failFromResponse(
            response,
            'Expected 200 with a designs array or paginated designs array'
          );
    });
    if (!designsResult.passed) failures += 1;
  } else {
    console.log('SKIP Get All Designs | no login token available');
  }

  if (!fs.existsSync(DST_FILE_PATH)) {
    const result = {
      passed: false,
      status: 'N/A',
      summary: `DST file not found: ${DST_FILE_PATH}`,
    };
    printResult({ name: 'DST Parser Endpoint', ...result });
    failures += 1;
  } else {
    const parserResult = await runTest('DST Parser Endpoint', async () => {
      const form = new FormData();
      form.append('file', fs.createReadStream(DST_FILE_PATH), {
        filename: path.basename(DST_FILE_PATH),
        contentType: 'application/octet-stream',
      });
      const response = await client.post(DST_PARSER_URL, form, {
        headers: form.getHeaders(),
        timeout: 120000,
      });
      const data = response.data;
      const passed =
        response.status === 200 &&
        data?.success === true &&
        Array.isArray(data.stitches) &&
        Array.isArray(data.colorBlocks) &&
        Number.isFinite(data.width) &&
        Number.isFinite(data.height) &&
        Object.prototype.hasOwnProperty.call(data, 'color_changes');
      return passed
        ? {
            passed,
            status: response.status,
            summary: JSON.stringify({
              success: data.success,
              stitches: data.stitches.length,
              colorBlocks: data.colorBlocks.length,
              width: data.width,
              height: data.height,
              color_changes: data.color_changes,
            }),
          }
        : failFromResponse(
            response,
            'Expected success, stitches, colorBlocks, width, height, and color_changes'
          );
    });
    if (!parserResult.passed) failures += 1;
  }

  if (token) {
    const createResult = await runTest('Create Design with DST (Admin)', async () => {
      const form = new FormData();
      form.append('image', PNG_BUFFER, {
        filename: 'vercel-test.png',
        contentType: 'image/png',
      });
      form.append('dstFile', fs.createReadStream(DST_FILE_PATH), {
        filename: path.basename(DST_FILE_PATH),
        contentType: 'application/octet-stream',
      });
      form.append('title', 'Vercel Test DST');
      form.append('stitchCount', '30385');
      form.append('width', '127.4');
      form.append('height', '114.6');
      form.append('notes', 'Test from Vercel');
      form.append(
        'colorGuide',
        JSON.stringify([
          {
            colorName: 'Green',
            code: '3045',
            hexCode: '#008000',
          },
        ])
      );
      const response = await client.post(`${API_URL}/designs`, form, {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${token}`,
        },
        timeout: 120000,
      });
      const data = response.data;
      const passed =
        response.status === 201 &&
        data?.hasDst === true &&
        data.dstData !== null &&
        typeof data.dstData === 'object';
      return passed
        ? {
            passed,
            status: response.status,
            summary: responseSummary(data),
          }
        : failFromResponse(
            response,
            'Expected 201 with hasDst=true and dstData'
          );
    });
    if (!createResult.passed) failures += 1;
  } else {
    console.log('SKIP Create Design with DST (Admin) | no login token available');
  }

  const corsResult = await runTest('CORS Preflight Check', async () => {
    const response = await client.options(`${API_URL}/auth/login`, {
      headers: {
        Origin: 'http://localhost:8081',
        'Access-Control-Request-Method': 'POST',
      },
    });
    const allowOrigin = response.headers['access-control-allow-origin'];
    const passed =
      [200, 204].includes(response.status) && typeof allowOrigin === 'string';
    return passed
      ? {
          passed,
          status: response.status,
          summary: `Access-Control-Allow-Origin: ${allowOrigin}`,
        }
      : {
          ...failFromResponse(
            response,
            'Expected 200/204 with Access-Control-Allow-Origin'
          ),
          errorBody: {
            response: response.data,
            headers: {
              'access-control-allow-origin': allowOrigin,
            },
          },
        };
  });
  if (!corsResult.passed) failures += 1;

  if (loginWasUnauthorized) {
    console.log(
      'Admin login returned 401. Supply the correct credentials via ADMIN_EMAIL and ADMIN_PASSWORD, then rerun.'
    );
  }

  console.log(
    `\nFinished: ${6 - failures} passed, ${failures} failed.`
  );
  if (failures > 0) process.exitCode = 1;
};

main().catch((error) => {
  console.error(`Test runner failed: ${redact(error.message || error)}`);
  process.exitCode = 1;
});

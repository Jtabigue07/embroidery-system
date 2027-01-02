const axios = require('axios');
const FormData = require('form-data');
const path = require('path');
const zlib = require('zlib');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const API_BASE_URL = (
  process.env.API_BASE_URL || 'https://embroidery-system-delta.vercel.app/api'
).replace(/\/+$/, '');

// ---- Color hex lookup ----
const HEX = {
  Black: '#000000',
  White: '#FFFFFF',
  'Off White': '#F5F5F5',
  Red: '#E60000',
  Maroon: '#800000',
  Gray: '#999999',
  'D Gray': '#555555',
  'D-Gray': '#555555',
  'L Gray': '#BBBBBB',
  'L-Gray': '#BBBBBB',
  'D Purple': '#4B0082',
  'D-Purple': '#4B0082',
  'L Purple': '#B79CE8',
  'L-Purple': '#B79CE8',
  Purple: '#8E44AD',
  Cyan: '#00BCD4',
  'D Cyan': '#00838F',
  'D-Cyan': '#00838F',
  'A Blue': '#1565C0',
  'A-Blue': '#1565C0',
  'R Blue': '#0D47A1',
  'R-Blue': '#0D47A1',
  'D Blue': '#0A2E6B',
  'D-Blue': '#0A2E6B',
  'N Blue': '#0A2E6B',
  'N-Blue': '#0A2E6B',
  'L Blue': '#64B5F6',
  'L-Blue': '#64B5F6',
  Blue: '#1E88E5',
  'F Pink': '#FF69B4',
  'F pink': '#FF69B4',
  'F-Pink': '#FF69B4',
  Pink: '#FFB6C1',
  'L Pink': '#F8BBD0',
  'L-Pink': '#F8BBD0',
  Green: '#4CAF50',
  'M Green': '#66BB6A',
  'D Green': '#1B5E20',
  'A Green': '#7CB342',
  Fatigue: '#7A7A2E',
  Orange: '#FF9800',
  'Y Gold': '#FFC107',
};

// Auto-fill code from colorName when code is empty/missing
const color = (colorName, code) => ({
  colorName,
  code:
    code !== undefined && code !== ''
      ? code
      : colorName.toUpperCase().replace(/\s+/g, '-'),
  hexCode: HEX[colorName] || '#999999',
});

const FLAME_NOTE =
  'Kailangan magkasunod lang ang needle ng tatlong kulay.';

const designs = [
  // ==================== COMBi FIRE STELLAR (7) ====================

  // 1
  {
    title: 'COMBi FIRE STELLAR BLACK RED',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes:
      'Pagtahihin ang needle ng BLACK at 2292. Kailangan magkatabi din ang BLACK at WHITE',
    colorGuide: [
      color('Black'),
      color('Black'),
      color('Black'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // 2
  {
    title: 'COMBi FIRE STELLAR PURPLE',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes:
      'Pagtahihin ang needle ng 3781, 8246. Pagtahihin din ang needle ng 3796 at 8359. Hanapan ng bakanteng needle ang 3777.',
    colorGuide: [
      color('D Purple', '3781'),
      color('D Purple', '8246'),
      color('D Purple', '8246'),
      color('L Purple', '3796'),
      color('Purple', '8359'),
      color('L Purple', '3777'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // 3
  {
    title: 'COMBi FIRE STELLAR CYAN',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes:
      'Pagtahihin ang needle ng 5376 at 8491. Pagtahihin din ang needle ng 8429 at 8997. Hanapan ng bakanteng needle ang 5392.',
    colorGuide: [
      color('Cyan', '5376'),
      color('Cyan', '8491'),
      color('Cyan', '8491'),
      color('A Blue', '8429'),
      color('D-Gray', '8997'),
      color('D Cyan', '5392'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // 4
  {
    title: 'COMBi FIRE STELLAR PINK',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes:
      'Pagtahihin ang needle ng 7011 at 8342. Pagtahihin din ang needle ng 8903 at 7340.',
    colorGuide: [
      color('F Pink', '7011'),
      color('Pink', '8342'),
      color('Pink', '8342'),
      color('L Gray', '8903'),
      color('D Gray', '7340'),
      color('White'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // 5
  {
    title: 'COMBi FIRE STELLAR BLACK WHITE',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes:
      'Pagtahihin ang needle ng BLACK at WHITE, kailangan katabi din ng WHITE ang 6730.',
    colorGuide: [
      color('Black'),
      color('Black'),
      color('Black'),
      color('White'),
      color('Off White', '6730'),
      color('White'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // 6
  {
    title: 'COMBi FIRE STELLAR BLACK RED W/ WHITE BORDER',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes: 'Pagtahihin ang needle BLACK at WHITE.',
    colorGuide: [
      color('Black'),
      color('Black'),
      color('White'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // 7
  {
    title: 'COMBi FIRE STELLAR BLUE',
    stitchCount: 41098,
    width: 129,
    height: 208,
    notes:
      'Pagtahihin ang needle ng 7204 at 8444 Pagtahihin din ang needle ng 8903 at 3654. Hanapan ng bakanteng needle ang 7198.',
    colorGuide: [
      color('R Blue', '7204'),
      color('D Blue', '8444'),
      color('D Blue', '8444'),
      color('L Gray', '8903'),
      color('Blue', '3654'),
      color('L Blue', '7198'),
      color('White'),
      color('Black'),
      color('D Gray', '7340'),
      color('Gray', '3340'),
    ],
  },

  // ==================== FLAME (14) ====================

  // 8
  {
    title: 'FLAME PINK',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('L Purple', '8359'),
      color('F pink', '7011'),
      color('R Blue', '3698'),
      color('R Blue', '3698'),
    ],
  },

  // 9
  {
    title: 'FLAME WHITE GRAY',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('White'),
      color('Gray', '3334'),
      color('L Gray', '3340'),
      color('L Gray', '3340'),
    ],
  },

  // 10
  {
    title: 'FLAME GREEN',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('Green', '3206'),
      color('M Green', '7154'),
      color('D Green', '3045'),
      color('D Green', '3045'),
    ],
  },

  // 11
  {
    title: 'FLAME BLUE',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('L Blue', '3654'),
      color('L Gray', '8903'),
      color('R Blue', '7204'),
      color('R Blue', '7204'),
    ],
  },

  // 12
  {
    title: 'FLAME CYAN BLUE',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('L Blue', '3654'),
      color('A Blue', '8429'),
      color('N Blue', '8446'),
      color('N Blue', '8446'),
    ],
  },

  // 13
  {
    title: 'FLAME BLACK CYAN',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('D Gray', '8997'),
      color('Cyan', '8491'),
      color('Black'),
      color('Black'),
    ],
  },

  // 14
  {
    title: 'FLAME ALL WHITE',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: '',
    colorGuide: [
      color('White'),
      color('White'),
      color('White'),
      color('White'),
    ],
  },

  // 15
  {
    title: 'FLAME GRAY',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('Gray', '3334'),
      color('L Gray', '8903'),
      color('D Gray', '7340'),
      color('D Gray', '7340'),
    ],
  },

  // 16
  {
    title: 'FLAME FATIGUE GREEN',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('A Green', '8505'),
      color('M Green', '7154'),
      color('Fatigue', '7116'),
      color('Fatigue', '7116'),
    ],
  },

  // 17
  {
    title: 'FLAME BLACK PURPLE',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: 'Dapat magkatabi ang needle ng 8246 at Black',
    colorGuide: [
      color('Purple', '8246'),
      color('Purple', '8246'),
      color('Black'),
      color('Black'),
    ],
  },

  // 18
  {
    title: 'FLAME BLACK RED',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: 'Dapat magkatabi ang needle ng 2292 at Black',
    colorGuide: [
      color('Red', '2292'),
      color('Red', '2292'),
      color('Black'),
      color('Black'),
    ],
  },

  // 19
  {
    title: 'FLAME ALL BLACK',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: '',
    colorGuide: [
      color('Black'),
      color('Black'),
      color('Black'),
      color('Black'),
    ],
  },

  // 20
  {
    title: 'FLAME PURPLE',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('Gray', '3334'),
      color('L Gray', '8903'),
      color('D Gray', '7340'),
      color('D Gray', '7340'),
    ],
  },

  // 21
  {
    title: 'FLAME RED',
    stitchCount: 136365,
    width: 356,
    height: 384,
    notes: FLAME_NOTE,
    colorGuide: [
      color('Orange', '2454'),
      color('Y Gold', '2387'),
      color('Red', '2292'),
      color('Red', '2292'),
    ],
  },

  // ==================== WILD FIRE (9) ====================

  // 22
  {
    title: 'WILD FIRE BLUE',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('R-Blue', '7204'),
      color('D-Blue', '8444'),
      color('Blue', '3654'),
      color('D-Blue', '8444'),
      color('L-Gray', '8903'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 23
  {
    title: 'WILD FIRE CYAN',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('D-Gray', '8997'),
      color('D-Cyan', '5392'),
      color('Cyan', '8491'),
      color('D-Cyan', '5392'),
      color('A-Blue', '8429'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 24 — title preserved exactly as spec ("WILD FFIRE DARK RED")
  {
    title: 'WILD FFIRE DARK RED',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('N-Blue', '8448'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('Red', '2292'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 25
  {
    title: 'WILD FIRE WHITE',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('N Blue', '8448'),
      color('Off White', '6730'),
      color('White'),
      color('Off White', '6730'),
      color('White'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 26
  {
    title: 'WILD FIRE GRAY',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('D Gray', '7340'),
      color('D Gray', '8997'),
      color('Gray', '3334'),
      color('D Gray', '8997'),
      color('L Gray', '8903'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 27
  {
    title: 'WILD FIRE DARK PURPLE',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('D-Purple', '3781'),
      color('Purple', '8359'),
      color('D-Purple', '8246'),
      color('Purple', '8359'),
      color('L-Purple', '3777'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 28
  {
    title: 'WILD FIRE PURPLE',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('D Purple', '8246'),
      color('D Purple', '3781'),
      color('L Purple', '3777'),
      color('D Purple', '3781'),
      color('L Gray', '8903'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 29
  {
    title: 'WILD FIRE PINK',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('Pink', '8342'),
      color('F Pink', '7011'),
      color('L Pink', '8314'),
      color('F Pink', '7011'),
      color('White'),
      color('White'),
      color('Gray', '3340'),
    ],
  },

  // 30
  {
    title: 'WILD FIRE RED ORANGE',
    stitchCount: 38685,
    width: 152,
    height: 172,
    notes: '',
    colorGuide: [
      color('Red', '2292'),
      color('Maroon', '2307'),
      color('Orange', '2454'),
      color('Maroon', '2307'),
      color('Y Gold', '2387'),
      color('White'),
      color('Gray', '3340'),
    ],
  },
];

// ---- Placeholder PNG generator ----
const crcTable = new Uint32Array(256);
for (let index = 0; index < crcTable.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
}

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const pngChunk = (type, data) => {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, checksum]);
};

const createPlaceholderPng = () => {
  const width = 256;
  const height = 256;
  const rowLength = width * 3 + 1;
  const rawPixels = Buffer.alloc(rowLength * height);

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * rowLength;
    rawPixels[rowOffset] = 0;
    for (let x = 0; x < width; x += 1) {
      const pixelOffset = rowOffset + 1 + x * 3;
      rawPixels[pixelOffset] = 233;
      rawPixels[pixelOffset + 1] = 30;
      rawPixels[pixelOffset + 2] = 99;
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', zlib.deflateSync(rawPixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
};

// ---- Error helpers ----
const getErrorMessage = (error) => {
  if (axios.isAxiosError(error)) {
    const responseMessage = error.response?.data?.message;
    if (typeof responseMessage === 'string' && responseMessage.trim()) {
      return responseMessage;
    }
    return error.response?.status
      ? `Request failed with HTTP ${error.response.status}.`
      : 'Unable to reach the backend API.';
  }
  return error instanceof Error ? error.message : 'Unexpected error.';
};

// ---- API helpers ----
const login = async (email, password) => {
  const response = await axios.post(
    `${API_BASE_URL}/auth/login`,
    { email, password },
    { timeout: 30000 }
  );

  if (typeof response.data?.token !== 'string' || !response.data.token) {
    throw new Error('Login response did not include an authentication token.');
  }

  return response.data.token;
};

const findExistingDesign = async (token, title) => {
  const response = await axios.get(`${API_BASE_URL}/designs`, {
    headers: { Authorization: `Bearer ${token}` },
    params: { search: title, page: 1, limit: 100 },
    timeout: 30000,
  });

  if (!Array.isArray(response.data?.designs)) {
    throw new Error('The designs endpoint returned an unexpected response.');
  }

  const normalizedTitle = title.trim().toLowerCase();
  return response.data.designs.find(
    (design) =>
      typeof design.title === 'string' &&
      design.title.trim().toLowerCase() === normalizedTitle
  );
};

const createDesign = async (token, design, placeholderImage) => {
  const form = new FormData();
  form.append('image', placeholderImage, {
    filename: 'embroidery-placeholder.png',
    contentType: 'image/png',
  });
  form.append('title', design.title);
  form.append('stitchCount', String(design.stitchCount));
  form.append('width', String(design.width));
  form.append('height', String(design.height));
  form.append('notes', design.notes);
  form.append('colorGuide', JSON.stringify(design.colorGuide));
  // No dstData / dstFile sent → backend sets hasDst: false

  const response = await axios.post(`${API_BASE_URL}/designs`, form, {
    headers: {
      ...form.getHeaders(),
      Authorization: `Bearer ${token}`,
    },
    maxBodyLength: Infinity,
    timeout: 60000,
  });

  return response.data;
};

// ---- Main ----
const main = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env or the shell environment.'
    );
  }

  console.log(`Seeding ${designs.length} designs → ${API_BASE_URL}`);

  const token = await login(email, password);
  const placeholderImage = createPlaceholderPng();
  let createdCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const design of designs) {
    try {
      const existing = await findExistingDesign(token, design.title);
      if (existing) {
        skippedCount += 1;
        console.log(
          `SKIPPED: "${design.title}" already exists (ID: ${existing._id}; hasDst: ${Boolean(existing.hasDst)}).`
        );
        continue;
      }

      const created = await createDesign(token, design, placeholderImage);
      if (!created?._id) {
        throw new Error('Create response did not include a design ID.');
      }

      createdCount += 1;
      console.log(
        `CREATED: "${design.title}" (ID: ${created._id}; hasDst: ${String(created.hasDst)}).`
      );

      if (created.hasDst !== false) {
        failedCount += 1;
        console.error(
          `WARNING: "${design.title}" was created, but the API did not confirm hasDst: false.`
        );
      }
    } catch (error) {
      failedCount += 1;
      console.error(`FAILED: "${design.title}" — ${getErrorMessage(error)}`);
    }
  }

  console.log(
    `Seed summary: ${createdCount} created, ${skippedCount} skipped, ${failedCount} failed.`
  );

  if (failedCount > 0) {
    process.exitCode = 1;
  }
};

main().catch((error) => {
  console.error(`Seed aborted: ${getErrorMessage(error)}`);
  process.exitCode = 1;
});
/**
 * Lightweight standard QR Code generator for RFC 5545 calendar subscription URLs.
 * Implements ISO/IEC 18004 standard Byte Mode with Reed-Solomon Error Correction.
 */

// Galois Field (GF 2^8) tables with polynomial 0x11d (285)
const EXP_TABLE: number[] = new Array(512).fill(0);
const LOG_TABLE: number[] = new Array(256).fill(0);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x;
    EXP_TABLE[i + 255] = x;
    LOG_TABLE[x] = i;
    x = (x << 1) ^ (x >= 128 ? 0x11d : 0);
  }
  LOG_TABLE[0] = 0;
})();

function gfMul(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
}

function polyMultiply(p1: number[], p2: number[]): number[] {
  const result: number[] = new Array(p1.length + p2.length - 1).fill(0);
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      result[i + j] ^= gfMul(p1[i], p2[j]);
    }
  }
  return result;
}

function getGeneratorPoly(degree: number): number[] {
  let poly: number[] = [1];
  for (let i = 0; i < degree; i++) {
    poly = polyMultiply(poly, [1, EXP_TABLE[i]]);
  }
  return poly;
}

function calcReedSolomon(data: number[], ecLength: number): number[] {
  const gen = getGeneratorPoly(ecLength);
  const result: number[] = new Array(data.length + ecLength).fill(0);
  for (let i = 0; i < data.length; i++) {
    result[i] = data[i];
  }

  for (let i = 0; i < data.length; i++) {
    const lead = result[i];
    if (lead !== 0) {
      for (let j = 0; j < gen.length; j++) {
        result[i + j] ^= gfMul(gen[j], lead);
      }
    }
  }
  return result.slice(data.length);
}

// Version table configs for QR Code Byte mode (Level M)
interface QrVersionConfig {
  version: number;
  size: number;
  totalBytes: number;
  dataBytes: number;
  ecBytes: number;
  alignments: number[];
}

const QR_VERSIONS: QrVersionConfig[] = [
  { version: 1, size: 21, totalBytes: 26, dataBytes: 16, ecBytes: 10, alignments: [] },
  { version: 2, size: 25, totalBytes: 44, dataBytes: 28, ecBytes: 16, alignments: [6, 18] },
  { version: 3, size: 29, totalBytes: 70, dataBytes: 44, ecBytes: 26, alignments: [6, 22] },
  { version: 4, size: 33, totalBytes: 100, dataBytes: 64, ecBytes: 36, alignments: [6, 26] },
  { version: 5, size: 37, totalBytes: 134, dataBytes: 86, ecBytes: 48, alignments: [6, 30] },
  { version: 6, size: 41, totalBytes: 172, dataBytes: 108, ecBytes: 64, alignments: [6, 34] },
  { version: 7, size: 45, totalBytes: 196, dataBytes: 124, ecBytes: 72, alignments: [6, 22, 38] },
  { version: 8, size: 49, totalBytes: 242, dataBytes: 154, ecBytes: 88, alignments: [6, 24, 42] },
];

function pickVersion(dataLength: number): QrVersionConfig {
  // Byte mode header: 4-bit mode + 8-bit length indicator
  const neededBytes = dataLength + 2;
  for (const v of QR_VERSIONS) {
    if (v.dataBytes >= neededBytes) return v;
  }
  return QR_VERSIONS[QR_VERSIONS.length - 1];
}

function encodeData(text: string, config: QrVersionConfig): number[] {
  const enc = new TextEncoder();
  const textBytes = Array.from(enc.encode(text));
  const bitArray: number[] = [];

  // Push 4-bit mode indicator for Byte mode (0100)
  bitArray.push(0, 1, 0, 0);

  // Push 8-bit character count indicator
  const len = textBytes.length;
  for (let i = 7; i >= 0; i--) {
    bitArray.push((len >> i) & 1);
  }

  // Push byte data
  for (const byte of textBytes) {
    for (let i = 7; i >= 0; i--) {
      bitArray.push((byte >> i) & 1);
    }
  }

  // Terminator (up to 4 zeroes)
  const maxBits = config.dataBytes * 8;
  const termLen = Math.min(4, maxBits - bitArray.length);
  for (let i = 0; i < termLen; i++) bitArray.push(0);

  // Pad to multiple of 8 bits
  while (bitArray.length % 8 !== 0) bitArray.push(0);

  // Convert bits to bytes
  const bytes: number[] = new Array(config.dataBytes).fill(0);
  for (let i = 0; i < bitArray.length; i += 8) {
    let byteVal = 0;
    for (let j = 0; j < 8; j++) {
      byteVal = (byteVal << 1) | bitArray[i + j];
    }
    bytes[i / 8] = byteVal;
  }

  // Alternate pad bytes (0xEC, 0x11)
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  for (let i = bitArray.length / 8; i < config.dataBytes; i++) {
    bytes[i] = padBytes[padIdx % 2];
    padIdx++;
  }

  return bytes;
}

function createMatrix(size: number): { data: boolean[][]; reserved: boolean[][] } {
  const data: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  return { data, reserved };
}

function placeFinderPattern(
  matrix: { data: boolean[][]; reserved: boolean[][] },
  r: number,
  c: number
) {
  for (let y = -1; y <= 7; y++) {
    for (let x = -1; x <= 7; x++) {
      const row = r + y;
      const col = c + x;
      if (row < 0 || row >= matrix.data.length || col < 0 || col >= matrix.data.length) continue;
      matrix.reserved[row][col] = true;
      const isBlack =
        (y >= 0 && y <= 6 && (x === 0 || x === 6)) ||
        (x >= 0 && x <= 6 && (y === 0 || y === 6)) ||
        (y >= 2 && y <= 4 && x >= 2 && x <= 4);
      matrix.data[row][col] = isBlack;
    }
  }
}

function placeAlignments(
  matrix: { data: boolean[][]; reserved: boolean[][] },
  coords: number[]
) {
  for (const r of coords) {
    for (const c of coords) {
      if (matrix.reserved[r][c]) continue;
      for (let y = -2; y <= 2; y++) {
        for (let x = -2; x <= 2; x++) {
          matrix.reserved[r + y][c + x] = true;
          const isBlack = Math.max(Math.abs(y), Math.abs(x)) !== 1;
          matrix.data[r + y][c + x] = isBlack;
        }
      }
    }
  }
}

function placeTimingPatterns(matrix: { data: boolean[][]; reserved: boolean[][] }, size: number) {
  for (let i = 8; i < size - 8; i++) {
    const isDark = i % 2 === 0;
    if (!matrix.reserved[6][i]) {
      matrix.data[6][i] = isDark;
      matrix.reserved[6][i] = true;
    }
    if (!matrix.reserved[i][6]) {
      matrix.data[i][6] = isDark;
      matrix.reserved[i][6] = true;
    }
  }
}

function placeFormatInfo(matrix: { data: boolean[][]; reserved: boolean[][] }, size: number) {
  // Format bits for Level M, Mask 0 (0b101010000010010 XOR 0b101010000010010 = 0x5412)
  const formatBits = 0x5412;
  const bits: boolean[] = [];
  for (let i = 14; i >= 0; i--) {
    bits.push(((formatBits >> i) & 1) === 1);
  }

  // Top-left
  for (let i = 0; i <= 5; i++) matrix.data[8][i] = bits[i];
  matrix.data[8][7] = bits[6];
  matrix.data[8][8] = bits[7];
  matrix.data[7][8] = bits[8];
  for (let i = 9; i <= 14; i++) matrix.data[14 - i][8] = bits[i];

  // Top-right & Bottom-left
  for (let i = 0; i <= 6; i++) matrix.data[8][size - 1 - i] = bits[i];
  for (let i = 7; i <= 14; i++) matrix.data[size - 15 + i][8] = bits[i];

  // Dark module
  matrix.data[size - 8][8] = true;
}

function placeDataBits(
  matrix: { data: boolean[][]; reserved: boolean[][] },
  allBits: boolean[],
  size: number
) {
  let bitIdx = 0;
  let upwards = true;

  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--; // skip timing vertical

    const rows = upwards
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i);

    for (const r of rows) {
      for (const col of [right, right - 1]) {
        if (!matrix.reserved[r][col]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : false;
          // Apply Mask Pattern 0: (row + col) % 2 == 0
          const mask = (r + col) % 2 === 0;
          matrix.data[r][col] = mask ? !bit : bit;
        }
      }
    }
    upwards = !upwards;
  }
}

/**
 * Generates a 2D boolean matrix representing the QR Code.
 */
export function generateQrMatrix(text: string): boolean[][] {
  const config = pickVersion(text.length);
  const dataBytes = encodeData(text, config);
  const ecBytes = calcReedSolomon(dataBytes, config.ecBytes);

  // Combine data + ec bytes
  const combined = [...dataBytes, ...ecBytes];

  const allBits: boolean[] = [];
  for (const b of combined) {
    for (let i = 7; i >= 0; i--) {
      allBits.push(((b >> i) & 1) === 1);
    }
  }

  const { size, alignments } = config;
  const matrix = createMatrix(size);

  // Place Finder Patterns
  placeFinderPattern(matrix, 0, 0);
  placeFinderPattern(matrix, 0, size - 7);
  placeFinderPattern(matrix, size - 7, 0);

  // Place Alignment Patterns
  if (alignments.length > 0) {
    placeAlignments(matrix, alignments);
  }

  // Timing patterns & format
  placeTimingPatterns(matrix, size);

  // Reserve format areas
  for (let i = 0; i < 9; i++) {
    matrix.reserved[8][i] = true;
    matrix.reserved[i][8] = true;
    matrix.reserved[8][size - 1 - i] = true;
    matrix.reserved[size - 1 - i][8] = true;
  }

  placeDataBits(matrix, allBits, size);
  placeFormatInfo(matrix, size);

  return matrix.data;
}

/**
 * Generates an SVG path or string for the QR code.
 */
export function generateQrSvgPath(matrix: boolean[][], size = 200, margin = 2): string {
  const moduleCount = matrix.length + margin * 2;
  const moduleSize = size / moduleCount;
  let path = "";

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        const x = (c + margin) * moduleSize;
        const y = (r + margin) * moduleSize;
        path += `M${x.toFixed(2)},${y.toFixed(2)}h${moduleSize.toFixed(2)}v${moduleSize.toFixed(2)}h-${moduleSize.toFixed(2)}z `;
      }
    }
  }
  return path;
}

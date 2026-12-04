// The World in One Image — 4 December 2026.
// Copies the pre-rendered front page (entry.png) to the output directory.
// Usage:
//   node main.ts                 copy entry.png to $MAKEFUN_OUTPUT_DIR/entry.png
//   node main.ts --check         validate the PNG (magic, IEND + CRC, size, dimensions)
//   node main.ts --summary       print size, dimensions, sha256 and gate result
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(HERE, "entry.png");
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const MAX_BYTES = 1048576;
const MAX_DIM = 1024;
const STORY_COUNT = 9; // 1 lead story + 8 story cards on the front page

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// CRC-32 (IEEE) table, built once at load.
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface PngInfo {
  size: number;
  width: number;
  height: number;
  sha256: string;
}

// Validate the PNG fully: magic bytes, IHDR dimensions, every chunk's CRC,
// and a terminating IEND chunk. Returns the parsed info or throws a plain Error.
function inspectPng(buf: Buffer): PngInfo {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error("not a PNG (bad magic bytes)");
  }
  if (buf.length > MAX_BYTES) {
    throw new Error(`file too large: ${buf.length} bytes (max ${MAX_BYTES})`);
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let sawIend = false;
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    if (offset + 12 + length > buf.length) {
      throw new Error(`truncated chunk ${type}`);
    }
    const data = buf.subarray(offset + 8, offset + 8 + length);
    const storedCrc = buf.readUInt32BE(offset + 8 + length);
    const computed = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
    if (storedCrc !== computed) {
      throw new Error(`bad CRC in ${type} chunk`);
    }
    if (type === "IHDR") {
      width = buf.readUInt32BE(offset + 8);
      height = buf.readUInt32BE(offset + 12);
    }
    if (type === "IEND") {
      sawIend = true;
      if (offset + 12 + length !== buf.length) {
        throw new Error("trailing data after IEND");
      }
      break;
    }
    offset += 12 + length;
  }
  if (!sawIend) throw new Error("missing IEND chunk");
  if (width === 0 || height === 0) throw new Error("missing IHDR chunk");
  if (width > MAX_DIM || height > MAX_DIM) {
    throw new Error(`dimensions ${width}x${height} exceed ${MAX_DIM}x${MAX_DIM}`);
  }
  return {
    size: buf.length,
    width,
    height,
    sha256: createHash("sha256").update(buf).digest("hex"),
  };
}

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

const mode = process.argv[2] || "run";

if (mode === "--check") {
  let buf: Buffer;
  try {
    buf = readFileSync(SOURCE);
  } catch {
    fail(`cannot read ${SOURCE}`);
  }
  try {
    const info = inspectPng(buf!);
    console.log(`PASS: PNG ${info.width}x${info.height}, ${info.size} bytes, sha256 ${info.sha256}`);
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err));
  }
} else if (mode === "--summary") {
  let buf: Buffer;
  try {
    buf = readFileSync(SOURCE);
  } catch {
    fail(`cannot read ${SOURCE}`);
  }
  try {
    const info = inspectPng(buf!);
    console.log(`size: ${info.size} bytes`);
    console.log(`dimensions: ${info.width}x${info.height}`);
    console.log(`sha256: ${info.sha256}`);
    console.log(`stories: ${STORY_COUNT}`);
    console.log("gate: PASS");
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err));
  }
} else if (mode === "run") {
  // A plain byte copy: no rendering, no timestamps, so two runs are identical.
  mkdirSync(OUT_DIR, { recursive: true });
  copyFileSync(SOURCE, join(OUT_DIR, "entry.png"));
  const size = statSync(join(OUT_DIR, "entry.png")).size;
  console.log(`wrote ${join(OUT_DIR, "entry.png")} (${size} bytes)`);
} else {
  console.error(`FAIL: unknown mode ${mode} (expected run, --check or --summary)`);
  process.exit(1);
}

// src/utils/keycard.util.ts
//
// NEW (Reader Key Card). Pure functions only - no DB, no env, no I/O - so every
// byte of the card format can be unit-tested against the vendor's sample.
//
// Source of truth: "T12A-VT Key Card Design V1.02" (Funova, 2026-11-02).
//   - 128-byte payload, AES-128-ECB (no IV, no padding), CRC16 over bytes 0..125
//   - payload stored in data blocks 4,5,6 | 8,9,10 | 12,13   (trailers skipped)
//   - card-type flag in block 14 (written LAST)
//   - sector trailer = Key A(6) + access bits 78 77 88 + GPB 69 + Key B(6)
//
// Nothing in here ever logs or returns a key.

import crypto from "crypto";

// ───────────────────────── layout constants (V1.02 §3, §4) ─────────────────

export const KC = {
  DATA_LEN: 128,
  CRC_LEN: 2,
  CRC_OFFSET: 126,
  VERSION: 1,
  MAGIC: Buffer.from([0x4b, 0x43]), // "KC"
  FLAG_BYTE: 0x4b, // "K"
  DATA_BLOCKS: [4, 5, 6, 8, 9, 10, 12, 13] as const,
  FLAG_BLOCK: 14,
  TRAILER_BLOCKS: [7, 11, 15] as const,
  SECTORS: [1, 2, 3] as const,
  ACCESS_BITS: Buffer.from([0x78, 0x77, 0x88]),
  GPB: 0x69,
  TRANSPORT_KEY: Buffer.from("FFFFFFFFFFFF", "hex"),
  TRANSPORT_ACCESS: Buffer.from("FF078069", "hex"),
  OFF: {
    VERSION: 2,
    WINDOW: 3,
    SSID: 4,
    WIFI_PASSWORD: 20,
    INIT_PASSWORD: 32,
    SERVER: 40,
    PORT: 96,
    SIGN_KEY: 98,
    USER_KEY_A: 114,
    EXT: 120,
  },
  LEN: {
    SSID: 16,
    WIFI_PASSWORD: 12,
    INIT_PASSWORD: 8,
    SERVER: 56,
    SIGN_KEY: 16,
    USER_KEY_A: 6,
    EXT: 6,
  },
} as const;

/** The trailer block that belongs to a data block's sector. */
export function trailerBlockFor(block: number): number {
  return Math.floor(block / 4) * 4 + 3;
}

export interface KeyCardConfig {
  /** 0 = configurable any time while uninitialised, 1..255 = minutes after power-on */
  configWindowMin: number;
  wifiSsid: string;
  wifiPassword: string;
  /** exactly 8 chars, case sensitive */
  initPassword: string;
  /** host, optionally with http(s):// and a path, max 56 bytes */
  serverAddress: string;
  /** 0 = default port (80/443) */
  port: number;
  /** up to 16 chars, or null/"" = leave the field all 00 */
  signKey: string | null;
}

// ───────────────────────── small helpers ────────────────────────────────────

const PRINTABLE = /^[\x20-\x7e]*$/;
const NO_SPACE_PRINTABLE = /^[\x21-\x7e]*$/;

function isAscii(s: string, allowSpace: boolean): boolean {
  return (allowSpace ? PRINTABLE : NO_SPACE_PRINTABLE).test(s);
}

export function toHex(b: Buffer): string {
  return b.toString("hex").toUpperCase();
}

export function fromHex(hex: string, bytes: number, label = "value"): Buffer {
  const clean = hex.replace(/[\s:-]/g, "");
  if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length !== bytes * 2) {
    throw new Error(
      `${label} must be ${bytes} bytes of hex (${bytes * 2} hex chars)`,
    );
  }
  return Buffer.from(clean, "hex");
}

/** Normalises a card UID to upper-case hex without separators (4, 7 or 10 bytes). */
export function normalizeUid(uid: string): string {
  const clean = uid.replace(/[\s:-]/g, "").toUpperCase();
  if (!/^[0-9A-F]+$/.test(clean) || ![8, 14, 20].includes(clean.length)) {
    throw new Error("Card UID must be 4, 7 or 10 bytes of hex");
  }
  return clean;
}

// ───────────────────────── CRC (Funova tcp_api_tcp_crc16) ───────────────────

/** Exact port of http_crc.c::tcp_api_tcp_crc16 (CRC-16/MODBUS with swapped result). */
export function crc16(data: Buffer): number {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let j = 0; j < 8; j++) {
      const tmp = crc & 0x01;
      crc = crc >> 1;
      if (tmp) crc = crc ^ 0xa001;
    }
  }
  return (((crc >> 8) + (crc << 8)) & 0xffff) >>> 0;
}

// ───────────────────────── config validation ────────────────────────────────

/** Returns a list of human-readable problems; empty list = valid. */
export function validateConfig(cfg: KeyCardConfig): string[] {
  const errs: string[] = [];
  const bytes = (s: string) => Buffer.byteLength(s, "latin1");

  if (
    !Number.isInteger(cfg.configWindowMin) ||
    cfg.configWindowMin < 0 ||
    cfg.configWindowMin > 255
  ) {
    errs.push("Config window must be a whole number of minutes from 0 to 255");
  }

  if (!isAscii(cfg.wifiSsid, true))
    errs.push("WiFi name may only use printable ASCII characters");
  if (bytes(cfg.wifiSsid) > KC.LEN.SSID)
    errs.push(`WiFi name can be at most ${KC.LEN.SSID} characters`);

  if (!isAscii(cfg.wifiPassword, true))
    errs.push("WiFi password may only use printable ASCII characters");
  if (bytes(cfg.wifiPassword) > KC.LEN.WIFI_PASSWORD) {
    errs.push(
      `WiFi password can be at most ${KC.LEN.WIFI_PASSWORD} characters (card limit)`,
    );
  }

  if (
    bytes(cfg.initPassword) !== KC.LEN.INIT_PASSWORD ||
    !isAscii(cfg.initPassword, false)
  ) {
    errs.push(
      `Init password must be exactly ${KC.LEN.INIT_PASSWORD} printable characters without spaces`,
    );
  }

  const host = cfg.serverAddress;
  if (!host || !isAscii(host, false)) {
    errs.push(
      "Server address is required and may only use printable ASCII without spaces",
    );
  } else {
    if (bytes(host) > KC.LEN.SERVER)
      errs.push(`Server address can be at most ${KC.LEN.SERVER} bytes`);
    if (!/^(https?:\/\/)?[A-Za-z0-9.-]+(:\d{1,5})?(\/\S*)?$/.test(host)) {
      errs.push(
        "Server address must look like host, host:port, http(s)://host or http(s)://host/path",
      );
    }
    const m = host.match(/^(?:https?:\/\/)?[A-Za-z0-9.-]+:(\d+)/);
    if (m && Number(m[1]) > 65535)
      errs.push("Port inside the server address is out of range");
  }

  if (!Number.isInteger(cfg.port) || cfg.port < 0 || cfg.port > 65535) {
    errs.push("Port must be 0 (default) or 1-65535");
  }

  if (cfg.signKey) {
    if (!isAscii(cfg.signKey, false))
      errs.push("Sign key may only use printable ASCII without spaces");
    if (bytes(cfg.signKey) > KC.LEN.SIGN_KEY)
      errs.push(`Sign key can be at most ${KC.LEN.SIGN_KEY} characters`);
  }
  return errs;
}

// ───────────────────────── plaintext build / parse ──────────────────────────

function putString(buf: Buffer, offset: number, maxLen: number, value: string) {
  // remaining bytes stay 00 (buffer is zero-filled); no trim, no terminator
  // needed when the field is full (V1.02 §4.3).
  Buffer.from(value, "latin1").copy(buf, offset, 0, maxLen);
}

function getString(
  buf: Buffer,
  offset: number,
  maxLen: number,
): { value: string; clean: boolean } {
  const raw = buf.subarray(offset, offset + maxLen);
  const nul = raw.indexOf(0);
  const end = nul === -1 ? maxLen : nul;
  // everything after the first 00 must also be 00 (padding rule)
  let clean = true;
  for (let i = end; i < maxLen; i++) if (raw[i] !== 0) clean = false;
  return { value: raw.subarray(0, end).toString("latin1"), clean };
}

/** Builds the 128-byte plaintext including the CRC. Throws if the config is invalid. */
export function buildPlaintext(cfg: KeyCardConfig): Buffer {
  const errs = validateConfig(cfg);
  if (errs.length) throw new Error(errs.join("; "));

  const p = Buffer.alloc(KC.DATA_LEN, 0);
  KC.MAGIC.copy(p, 0);
  p[KC.OFF.VERSION] = KC.VERSION;
  p[KC.OFF.WINDOW] = cfg.configWindowMin;
  putString(p, KC.OFF.SSID, KC.LEN.SSID, cfg.wifiSsid);
  putString(p, KC.OFF.WIFI_PASSWORD, KC.LEN.WIFI_PASSWORD, cfg.wifiPassword);
  putString(p, KC.OFF.INIT_PASSWORD, KC.LEN.INIT_PASSWORD, cfg.initPassword);
  putString(p, KC.OFF.SERVER, KC.LEN.SERVER, cfg.serverAddress);
  p.writeUInt16LE(cfg.port, KC.OFF.PORT);
  putString(p, KC.OFF.SIGN_KEY, KC.LEN.SIGN_KEY, cfg.signKey ?? "");
  // bytes 114..119 (user-card Key A) and 120..125 (extension) stay 00.
  const crc = crc16(p.subarray(0, KC.CRC_OFFSET));
  p[KC.CRC_OFFSET] = crc & 0xff; // low byte first
  p[KC.CRC_OFFSET + 1] = (crc >> 8) & 0xff;
  return p;
}

export interface ParsedPlaintext {
  ok: boolean;
  errors: string[];
  config: KeyCardConfig | null;
}

/** Reader-side checks: magic, version, CRC, string padding, field ranges. */
export function parsePlaintext(p: Buffer): ParsedPlaintext {
  const errors: string[] = [];
  if (p.length !== KC.DATA_LEN)
    return { ok: false, errors: ["Payload must be 128 bytes"], config: null };
  if (!p.subarray(0, 2).equals(KC.MAGIC)) errors.push("Bad magic");
  if (p[KC.OFF.VERSION] !== KC.VERSION)
    errors.push("Unknown structure version");

  const stored = p[KC.CRC_OFFSET] | (p[KC.CRC_OFFSET + 1] << 8);
  if (stored !== crc16(p.subarray(0, KC.CRC_OFFSET)))
    errors.push("CRC mismatch");

  const ssid = getString(p, KC.OFF.SSID, KC.LEN.SSID);
  const wpw = getString(p, KC.OFF.WIFI_PASSWORD, KC.LEN.WIFI_PASSWORD);
  const ipw = getString(p, KC.OFF.INIT_PASSWORD, KC.LEN.INIT_PASSWORD);
  const srv = getString(p, KC.OFF.SERVER, KC.LEN.SERVER);
  const sgn = getString(p, KC.OFF.SIGN_KEY, KC.LEN.SIGN_KEY);
  for (const [name, f] of [
    ["WiFi name", ssid],
    ["WiFi password", wpw],
    ["Server address", srv],
    ["Sign key", sgn],
  ] as const) {
    if (!f.clean) errors.push(`${name} is not zero-padded`);
  }
  if (
    p
      .subarray(
        KC.OFF.USER_KEY_A,
        KC.OFF.USER_KEY_A + KC.LEN.USER_KEY_A + KC.LEN.EXT,
      )
      .some((b) => b !== 0)
  ) {
    errors.push("Reserved bytes 114..125 must be 00");
  }

  const config: KeyCardConfig = {
    configWindowMin: p[KC.OFF.WINDOW],
    wifiSsid: ssid.value,
    wifiPassword: wpw.value,
    initPassword: ipw.value,
    serverAddress: srv.value,
    port: p.readUInt16LE(KC.OFF.PORT),
    signKey: sgn.value === "" ? null : sgn.value,
  };
  errors.push(...validateConfig(config));
  return { ok: errors.length === 0, errors, config };
}

// ───────────────────────── AES-128-ECB (Funova aes_api_data_aes) ────────────

function aesEcb(data: Buffer, key: Buffer, encrypt: boolean): Buffer {
  if (key.length !== 16) throw new Error("AES key must be 16 bytes");
  if (data.length === 0 || data.length % 16 !== 0)
    throw new Error("AES input must be a multiple of 16 bytes");
  const c = encrypt
    ? crypto.createCipheriv("aes-128-ecb", key, null)
    : crypto.createDecipheriv("aes-128-ecb", key, null);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(data), c.final()]);
}

export const encryptPayload = (plain: Buffer, aesKey: Buffer) =>
  aesEcb(plain, aesKey, true);
export const decryptPayload = (cipher: Buffer, aesKey: Buffer) =>
  aesEcb(cipher, aesKey, false);

// ───────────────────────── block mapping ────────────────────────────────────

export interface BlockData {
  block: number;
  data: Buffer; // 16 bytes
}

/** 128-byte payload -> 8 blocks in write order (4,5,6,8,9,10,12,13). */
export function payloadToBlocks(payload: Buffer): BlockData[] {
  if (payload.length !== KC.DATA_LEN)
    throw new Error("Payload must be 128 bytes");
  return KC.DATA_BLOCKS.map((block, i) => ({
    block,
    data: Buffer.from(payload.subarray(i * 16, i * 16 + 16)),
  }));
}

/** 8 blocks (any order) -> 128-byte payload. Throws unless exactly the 8 data blocks are present. */
export function blocksToPayload(
  blocks: { block: number; data: Buffer }[],
): Buffer {
  const byBlock = new Map<number, Buffer>();
  for (const b of blocks) {
    if (!(KC.DATA_BLOCKS as readonly number[]).includes(b.block))
      throw new Error(`Block ${b.block} is not a Key Card data block`);
    if (b.data.length !== 16)
      throw new Error(`Block ${b.block} must be 16 bytes`);
    if (byBlock.has(b.block)) throw new Error(`Block ${b.block} given twice`);
    byBlock.set(b.block, b.data);
  }
  if (byBlock.size !== KC.DATA_BLOCKS.length)
    throw new Error("All 8 data blocks (4,5,6,8,9,10,12,13) are required");
  return Buffer.concat(KC.DATA_BLOCKS.map((b) => byBlock.get(b)!));
}

/** Block 14: 4B 43 4B + 13 x 00 (16 bytes - the vendor sample shows 17 by mistake). */
export function buildFlagBlock(): Buffer {
  const b = Buffer.alloc(16, 0);
  KC.MAGIC.copy(b, 0);
  b[2] = KC.FLAG_BYTE;
  return b;
}

export function isFlagBlock(b: Buffer): boolean {
  return b.length === 16 && b.equals(buildFlagBlock());
}

// ───────────────────────── trailers & Key B ─────────────────────────────────

/** Key A(6) + 78 77 88 + 69 + Key B(6). */
export function buildTrailer(keyA: Buffer, keyB: Buffer): Buffer {
  if (keyA.length !== 6 || keyB.length !== 6)
    throw new Error("Key A and Key B must be 6 bytes");
  return Buffer.concat([keyA, KC.ACCESS_BITS, Buffer.from([KC.GPB]), keyB]);
}

/** Factory state of a blank card's trailer (used by "erase / reuse"). */
export function buildTransportTrailer(): Buffer {
  return Buffer.concat([
    KC.TRANSPORT_KEY,
    KC.TRANSPORT_ACCESS,
    KC.TRANSPORT_KEY,
  ]);
}

/**
 * Per-card Key B = first 6 bytes of HMAC-SHA256(master, "keycard-keyb-v1|" + UID).
 * Re-derivable any time from (master, UID), so it never has to be stored per card.
 */
export function deriveKeyB(master: Buffer, uidHex: string): Buffer {
  if (master.length < 16)
    throw new Error("Key B master secret must be at least 16 bytes");
  const uid = normalizeUid(uidHex);
  return crypto
    .createHmac("sha256", master)
    .update(`keycard-keyb-v1|${uid}`)
    .digest()
    .subarray(0, 6);
}

// ───────────────────────── server URL (V1.02 §4.3) ──────────────────────────

/** Final base URL the reader builds from the address + port fields. */
export function buildBaseUrl(host: string, port: number): string {
  let scheme = "http://";
  let rest = host;
  const m = host.match(/^(https?:\/\/)(.*)$/i);
  if (m) {
    scheme = m[1].toLowerCase();
    rest = m[2];
  }
  const slash = rest.indexOf("/");
  const hostPort = slash === -1 ? rest : rest.slice(0, slash);
  const path = slash === -1 ? "" : rest.slice(slash);
  const hasPort = /:\d+$/.test(hostPort);
  const authority = hasPort || port === 0 ? hostPort : `${hostPort}:${port}`;
  return `${scheme}${authority}${path}`;
}

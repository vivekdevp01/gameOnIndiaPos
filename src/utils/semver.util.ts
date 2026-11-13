// src/utils/semver.util.ts
//
// Tiny strict semver helper for the app-update system. Same ordering rules
// as the `semver` package electron-updater uses on the POS, so the server
// and the app always agree on "which version is newer".
//
// Accepted: MAJOR.MINOR.PATCH with an optional -prerelease (1.5.1, 1.6.0-beta.2).
// Rejected: leading "v", leading zeros, build metadata (+x), anything else.

const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?$/;

export function isValidVersion(v: unknown): v is string {
  return typeof v === "string" && v.length <= 32 && SEMVER_RE.test(v);
}

function parse(v: string) {
  const m = SEMVER_RE.exec(v);
  if (!m || v.length > 32) throw new Error(`Invalid version "${v}"`);
  return {
    core: [Number(m[1]), Number(m[2]), Number(m[3])],
    pre: m[4] ? m[4].split(".") : [],
  };
}

/** -1 if a < b, 0 if equal, 1 if a > b. Throws on an invalid version. */
export function compareVersions(a: string, b: string): number {
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    if (pa.core[i] !== pb.core[i]) return pa.core[i] < pb.core[i] ? -1 : 1;
  }
  // A version WITHOUT a prerelease is newer than one with it.
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const n = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < n; i++) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1; // fewer identifiers = lower
    if (y === undefined) return 1;
    if (x === y) continue;
    const xn = /^\d+$/.test(x);
    const yn = /^\d+$/.test(y);
    if (xn && yn) return Number(x) < Number(y) ? -1 : 1;
    if (xn) return -1; // numeric < alphanumeric
    if (yn) return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

export const versionLt = (a: string, b: string) => compareVersions(a, b) < 0;
export const versionGt = (a: string, b: string) => compareVersions(a, b) > 0;
export const versionGte = (a: string, b: string) => compareVersions(a, b) >= 0;
export const versionEq = (a: string, b: string) => compareVersions(a, b) === 0;

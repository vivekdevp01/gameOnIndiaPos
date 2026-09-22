// import { randomBytes } from "crypto";

// // Short, filename-safe unique ID (base64url alphabet: A-Za-z0-9-_),
// // replacing uuidv4() (36 characters) for filenames a physical reader
// // echoes back verbatim in its own requests - the vendor's hardware
// // apparently has a strict filename-length limit that a full UUID
// // exceeds, causing DownloadImg lookups to silently fail on the
// // device side. 8 characters (~48 bits of randomness) is more than
// // enough entropy at this app's real scale (a handful of theme-asset
// // uploads per device, ever) - collision risk is negligible, and the
// // DB's own UNIQUE constraint on filename would reject a genuine
// // collision outright rather than silently overwriting anything.
// export function shortId(length = 8): string {
//   return randomBytes(Math.ceil((length * 3) / 4))
//     .toString("base64url")
//     .slice(0, length);
// }

import { randomBytes } from "crypto";

// FIXED - was base64url (A-Za-z0-9-_), which could produce filenames
// containing "-" or "_" (confirmed: one real generated filename was
// "LL8Izm-y.png"). The vendor doc's own example filenames
// (theme1.png, logo1.png, AD_1776653546108.jpg) never contain a
// hyphen, and a reader whose filename-parsing is a simple embedded-C
// string-scanner could plausibly choke on that character even while
// the file's actual bytes download correctly - matching the exact
// symptom seen (DownloadImg succeeds server-side, reader's progress
// still gets stuck and reverts). Restricted to pure alphanumeric
// (A-Za-z0-9) to rule this out entirely.
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

// Short, filename-safe unique ID, replacing uuidv4() (36 characters)
// for filenames a physical reader echoes back verbatim in its own
// requests - the vendor's hardware has a strict filename-length
// limit that a full UUID exceeds, causing DownloadImg lookups to
// silently fail on the device side. 8 characters (~47 bits of
// randomness over a 62-character alphabet) is more than enough
// entropy at this app's real scale (a handful of theme-asset uploads
// per device, ever) - collision risk is negligible, and the DB's own
// UNIQUE constraint on filename would reject a genuine collision
// outright rather than silently overwriting anything.
export function shortId(length = 8): string {
  const bytes = randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return result;
}

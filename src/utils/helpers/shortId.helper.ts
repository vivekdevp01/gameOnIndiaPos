import { randomBytes } from "crypto";

// Short, filename-safe unique ID (base64url alphabet: A-Za-z0-9-_),
// replacing uuidv4() (36 characters) for filenames a physical reader
// echoes back verbatim in its own requests - the vendor's hardware
// apparently has a strict filename-length limit that a full UUID
// exceeds, causing DownloadImg lookups to silently fail on the
// device side. 8 characters (~48 bits of randomness) is more than
// enough entropy at this app's real scale (a handful of theme-asset
// uploads per device, ever) - collision risk is negligible, and the
// DB's own UNIQUE constraint on filename would reject a genuine
// collision outright rather than silently overwriting anything.
export function shortId(length = 8): string {
  return randomBytes(Math.ceil((length * 3) / 4))
    .toString("base64url")
    .slice(0, length);
}

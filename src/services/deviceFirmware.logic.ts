/**
 * Firmware status of a reader - pure functions (no DB), unit-tested.
 *
 * Uses the SAME comparison the reader gateway already uses when a reader asks
 * for its theme (getDeviceTheme -> updateFirmware:1): both versions are reduced
 * to digits ("Ver1.005a" and "1005" are the same version), and only a real
 * difference counts as "outdated". So what the Devices screen calls
 * "update available" is exactly what the reader itself will act on.
 */
export type FirmwareState =
  | "up_to_date" // reader runs the current firmware
  | "outdated" // reader runs something else than the current firmware
  | "unknown" // the reader has not reported a version yet
  | "no_firmware"; // no firmware has been uploaded at all

export interface FirmwareInfo {
  reported: string | null;
  latest: string | null;
  state: FirmwareState;
  updateAvailable: boolean;
}

export function normalizeFirmwareVersion(raw: string): string {
  return raw.replace(/[^0-9.]/g, "").replace(/\./g, "");
}

export function firmwareInfo(
  reported: string | null | undefined,
  latest: string | null | undefined,
): FirmwareInfo {
  const rep = reported?.trim() ? reported.trim() : null;
  const lat = latest?.trim() ? latest.trim() : null;
  const base = { reported: rep, latest: lat };
  if (!lat || !normalizeFirmwareVersion(lat)) {
    return { ...base, state: "no_firmware", updateAvailable: false };
  }
  if (!rep || !normalizeFirmwareVersion(rep)) {
    return { ...base, state: "unknown", updateAvailable: false };
  }
  const same = normalizeFirmwareVersion(rep) === normalizeFirmwareVersion(lat);
  return same
    ? { ...base, state: "up_to_date", updateAvailable: false }
    : { ...base, state: "outdated", updateAvailable: true };
}

// src/utils/sessionPolicy.ts
//
// How long a session may sit unused, and how long a platform token lives.
// One place so the backend and the app agree.
//
//   platform_admin           15 min idle, 2 h token (it can reach every company)
//   tenant_super_admin       30 min idle
//   controller/location_admin 30 min idle
//   cashier                  never idle-out (a front desk stays open all shift)
//   kiosk account            never idle-out (a wall tablet)
//   desktop app (non-platform) never idle-out (the till PC stays signed in)
//
// Every number can be changed with an env var, no code change:
//   SESSION_IDLE_PLATFORM_MIN, SESSION_IDLE_OWNER_MIN, SESSION_IDLE_MANAGER_MIN
//   (0 = never)
//   PLATFORM_JWT_EXPIRES_IN (default 2h)
function minutes(envName: string, fallback: number): number {
  const raw = process.env[envName];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function idleMinutesFor(
  role: string,
  opts: { kioskLocked?: boolean; client?: string },
): number {
  if (opts.kioskLocked) return 0;
  if (role === "platform_admin")
    return minutes("SESSION_IDLE_PLATFORM_MIN", 15);
  if (role === "cashier") return 0;
  if (opts.client === "desktop") return 0;
  if (role === "tenant_super_admin")
    return minutes("SESSION_IDLE_OWNER_MIN", 30);
  return minutes("SESSION_IDLE_MANAGER_MIN", 30);
}

export function tokenTtlFor(role: string): string | undefined {
  if (role === "platform_admin") {
    return process.env.PLATFORM_JWT_EXPIRES_IN || "2h";
  }
  return undefined; // the normal JWT_EXPIRES_IN (8h)
}

// "Windows - Chrome", "Android - Chrome", "GameOn desktop app", ...
export function describeDevice(userAgent: string | null): {
  client: "desktop" | "web";
  label: string;
} {
  const ua = String(userAgent || "");
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Android/i.test(ua)
      ? "Android"
      : /iPhone|iPad|iOS/i.test(ua)
        ? "iPhone/iPad"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "Mac"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Unknown device";
  if (/Electron/i.test(ua)) {
    return { client: "desktop", label: `GameOn desktop app - ${os}` };
  }
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /OPR\/|Opera/i.test(ua)
      ? "Opera"
      : /Chrome\//i.test(ua)
        ? "Chrome"
        : /Firefox\//i.test(ua)
          ? "Firefox"
          : /Safari\//i.test(ua)
            ? "Safari"
            : "Browser";
  return { client: "web", label: `${os} - ${browser}` };
}

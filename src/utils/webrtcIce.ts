import crypto from "crypto";

/**
 * Which servers the browsers use to find each other for the live screen view.
 *
 *  - STUN (free) lets most connections go direct.
 *  - TURN is the relay for networks that block direct connections (many shops,
 *    offices and mobile networks). Railway cannot run one, so use a hosted
 *    TURN service (Cloudflare Realtime, Metered, Twilio...) or your own coturn.
 *
 * Set on the server:
 *   WEBRTC_STUN_URLS   comma list, default: stun:stun.l.google.com:19302
 *   TURN_URLS          comma list, e.g. turn:turn.example.com:3478,turns:turn.example.com:443?transport=tcp
 *   TURN_USERNAME / TURN_CREDENTIAL      fixed credentials (hosted services)
 *   TURN_SHARED_SECRET                   coturn "use-auth-secret" (short-lived credentials)
 */
export function getIceServers(
  userId: string,
): { urls: string[]; username?: string; credential?: string }[] {
  const stun = (process.env.WEBRTC_STUN_URLS || "stun:stun.l.google.com:19302")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const out: { urls: string[]; username?: string; credential?: string }[] = [
    { urls: stun },
  ];
  const turn = (process.env.TURN_URLS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (turn.length) {
    if (process.env.TURN_SHARED_SECRET) {
      const username = `${Math.floor(Date.now() / 1000) + 3600}:${userId}`;
      const credential = crypto
        .createHmac("sha1", process.env.TURN_SHARED_SECRET)
        .update(username)
        .digest("base64");
      out.push({ urls: turn, username, credential });
    } else if (process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
      out.push({
        urls: turn,
        username: process.env.TURN_USERNAME,
        credential: process.env.TURN_CREDENTIAL,
      });
    }
  }
  return out;
}

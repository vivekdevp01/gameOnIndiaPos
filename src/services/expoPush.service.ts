// Thin wrapper around Expo's push API - free, no API key needed, just
// a POST to their endpoint with the recipient's token. See
// https://docs.expo.dev/push-notifications/sending-notifications/

interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

class ExpoPushService {
  private readonly ENDPOINT = "https://exp.host/--/api/v2/push/send";

  // Fire-and-forget by design - a failed push should never break the
  // real thing that triggered it (a successful payment, a confirmed
  // booking). Errors are logged, never thrown.
  async send(message: PushMessage) {
    if (!message.to || !message.to.startsWith("ExponentPushToken")) {
      // Not a real Expo push token - customer hasn't granted
      // permission, or hasn't opened the app since this shipped.
      // Nothing to send to, not an error.
      return;
    }
    try {
      const res = await fetch(this.ENDPOINT, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: message.to,
          title: message.title,
          body: message.body,
          data: message.data ?? {},
          sound: "default",
        }),
      });
      const json = await res.json();
      if (json?.data?.status === "error") {
        console.error("[push] Expo rejected the notification:", json.data);
      }
    } catch (err) {
      console.error("[push] failed to send:", err);
    }
  }
}

export default new ExpoPushService();

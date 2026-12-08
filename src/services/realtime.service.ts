// import type { Server as HttpServer } from "http";
// import { Server, Socket } from "socket.io";
// import { verifyAuthToken } from "../utils/jwt";
// import { getUserAuthState } from "../utils/userAuthCache";
// import userSessionService from "./userSession.service";
// import supportService from "./support.service";
// import liveAccessService from "./liveAccess.service";
// import supportDirectory from "./supportDirectory.service";
// import { SUPPORT_STAFF_ROLES } from "../constants/support.constants";
// import { rooms, setRealtimeServer } from "./realTimeBus";
// import logger from "../config/logger.config";

// interface SockUser {
//   id: string;
//   tenantId: string | null;
//   role: string;
//   locationIds: string[];
//   isStaff: boolean;
//   name: string;
// }

// /** A tiny per-socket limiter so one noisy browser cannot flood the server. */
// function limiter(max: number, perMs: number) {
//   let n = 0;
//   let t = Date.now();
//   return () => {
//     const now = Date.now();
//     if (now - t > perMs) {
//       t = now;
//       n = 0;
//     }
//     return ++n <= max;
//   };
// }

// /**
//  * Live Chat + live-session signalling over Socket.IO.
//  *
//  * Security model:
//  *  - the SAME login token as the REST API (checked on connect: active user,
//  *    token version, session);
//  *  - a ticket room is joined only after the normal ticket-visibility check;
//  *  - events carry ids only (never message text) - the screen re-fetches
//  *    through the permission-checked REST API;
//  *  - stream rooms are joined only by the two people allowed in that session.
//  * If sockets are unreachable the screens quietly fall back to polling.
//  */
// export async function initRealtime(httpServer: HttpServer): Promise<Server> {
//   const origins = (process.env.CORS_ORIGINS || "http://localhost:3000").split(
//     ",",
//   );
//   const io = new Server(httpServer, {
//     path: "/socket.io",
//     cors: { origin: origins, credentials: true },
//     // Railway's proxy closes idle connections - ping before that happens.
//     pingInterval: 20_000,
//     pingTimeout: 20_000,
//     maxHttpBufferSize: 64 * 1024,
//     transports: ["websocket", "polling"],
//   });

//   if (process.env.SOCKET_REDIS === "on") {
//     try {
//       const { createAdapter } = await import("@socket.io/redis-adapter");
//       const Redis = (await import("ioredis")).default;
//       const url = process.env.REDIS_URL || "redis://127.0.0.1:6379";
//       const pub = new Redis(url);
//       const sub = pub.duplicate();
//       pub.on("error", () => undefined);
//       sub.on("error", () => undefined);
//       io.adapter(createAdapter(pub, sub));
//       logger.info("[realtime] Redis adapter on");
//     } catch (err) {
//       logger.warn(
//         `[realtime] Redis adapter requested but not available: ${(err as Error).message}`,
//       );
//     }
//   }

//   io.use(async (socket, next) => {
//     try {
//       const token = String(socket.handshake.auth?.token || "");
//       if (!token) return next(new Error("unauthorized"));
//       const payload = verifyAuthToken(token);
//       if (process.env.AUTH_USER_CHECK !== "off") {
//         const st = await getUserAuthState(payload.sub);
//         if (!st || !st.isActive || (payload.tv ?? 0) !== st.tokenVersion)
//           return next(new Error("unauthorized"));
//       }
//       if (payload.sid && userSessionService.enabled()) {
//         const r = await userSessionService.check(payload.sid, {
//           userId: payload.sub,
//           role: payload.role,
//           kioskLocked: payload.kioskLocked,
//         });
//         if (!r.ok) return next(new Error("unauthorized"));
//       }
//       const isStaff = (SUPPORT_STAFF_ROLES as readonly string[]).includes(
//         payload.role,
//       );
//       const name = await supportDirectory
//         .getUserName(payload.sub)
//         .catch(() => "User");
//       socket.data.user = {
//         id: payload.sub,
//         tenantId: payload.tenantId ?? null,
//         role: payload.role,
//         locationIds: payload.locationIds ?? [],
//         isStaff,
//         name,
//       } as SockUser;
//       next();
//     } catch {
//       next(new Error("unauthorized"));
//     }
//   });

//   io.on("connection", (socket: Socket) => {
//     const u = socket.data.user as SockUser;
//     socket.join(rooms.user(u.id));
//     if (u.tenantId && !u.isStaff) socket.join(rooms.tenant(u.tenantId));
//     if (u.isStaff) socket.join(rooms.staffInbox());
//     const allow = limiter(40, 5000);
//     const liveRoles: Record<string, "viewer" | "sharer"> = {};

//     const safe =
//       (fn: (data: any, ack?: (r: any) => void) => Promise<void> | void) =>
//       async (data: any, ack?: (r: any) => void) => {
//         try {
//           if (!allow()) return ack?.({ ok: false, error: "Slow down." });
//           await fn(data || {}, ack);
//         } catch (err) {
//           ack?.({
//             ok: false,
//             error: (err as Error)?.message || "Something went wrong.",
//           });
//         }
//       };

//     /* ---------------- ticket rooms ---------------- */
//     socket.on(
//       "ticket:join",
//       safe(async ({ ticketId }, ack) => {
//         const id = String(ticketId || "");
//         if (!id) throw new Error("Missing ticket");
//         if (u.isStaff) {
//           await supportService.ticketForStaff(id);
//           socket.join(rooms.ticket(id));
//           socket.join(rooms.ticketStaff(id));
//         } else {
//           if (!u.tenantId) throw new Error("No access");
//           await supportService.visibleTicketForClient(
//             {
//               id: u.id,
//               tenantId: u.tenantId,
//               role: u.role,
//               locationIds: u.locationIds,
//             },
//             id,
//           );
//           socket.join(rooms.ticket(id));
//         }
//         ack?.({ ok: true });
//       }),
//     );
//     socket.on(
//       "ticket:leave",
//       safe(({ ticketId }) => {
//         const id = String(ticketId || "");
//         socket.leave(rooms.ticket(id));
//         socket.leave(rooms.ticketStaff(id));
//       }),
//     );

//     socket.on(
//       "typing",
//       safe(({ ticketId, on, internal }) => {
//         const id = String(ticketId || "");
//         if (!socket.rooms.has(rooms.ticket(id))) return;
//         const target =
//           u.isStaff && internal ? rooms.ticketStaff(id) : rooms.ticket(id);
//         socket
//           .to(target)
//           .emit("typing", {
//             ticketId: id,
//             by: u.isStaff ? "support" : "client",
//             name: u.name,
//             on: !!on,
//             internal: !!internal,
//           });
//       }),
//     );

//     socket.on(
//       "seen",
//       safe(async ({ ticketId }) => {
//         const id = String(ticketId || "");
//         if (!socket.rooms.has(rooms.ticket(id))) return;
//         const side = u.isStaff ? "support" : "client";
//         const at = await supportService.markSeen(side, id);
//         if (at)
//           socket
//             .to(rooms.ticket(id))
//             .emit("seen", { ticketId: id, by: side, at });
//       }),
//     );

//     /* ---------------- live session (screen view) ---------------- */
//     socket.on(
//       "live:join",
//       safe(async ({ sessionId, as }, ack) => {
//         const sid = String(sessionId || "");
//         const role = as === "viewer" ? "viewer" : "sharer";
//         await liveAccessService.joinCheck(u, sid, role);
//         socket.join(rooms.live(sid));
//         liveRoles[sid] = role;
//         socket
//           .to(rooms.live(sid))
//           .emit("live:peer", { sessionId: sid, role, event: "joined" });
//         const peers = (await io.in(rooms.live(sid)).fetchSockets())
//           .map((s) => (s.data as any).liveRole?.[sid])
//           .filter(Boolean);
//         ack?.({ ok: true, peers });
//       }),
//     );
//     // keep the role discoverable on the socket for fetchSockets()
//     socket.data.liveRole = liveRoles;

//     socket.on(
//       "live:signal",
//       safe(({ sessionId, data }) => {
//         const sid = String(sessionId || "");
//         if (!socket.rooms.has(rooms.live(sid)) || !liveRoles[sid]) return;
//         if (JSON.stringify(data ?? "").length > 32_000) return;
//         socket
//           .to(rooms.live(sid))
//           .emit("live:signal", { sessionId: sid, from: liveRoles[sid], data });
//       }),
//     );

//     socket.on(
//       "live:control",
//       safe(async ({ sessionId, action }) => {
//         const sid = String(sessionId || "");
//         const role = liveRoles[sid];
//         if (!role || !socket.rooms.has(rooms.live(sid))) return;
//         const map: Record<
//           string,
//           { by: "viewer" | "sharer" | "any"; event: any }
//         > = {
//           request: { by: "viewer", event: "control_requested" },
//           grant: { by: "sharer", event: "control_granted" },
//           deny: { by: "sharer", event: "control_denied" },
//           revoke: { by: "any", event: "control_revoked" },
//         };
//         const rule = map[String(action)];
//         if (!rule || (rule.by !== "any" && rule.by !== role)) return;
//         if (action === "request") {
//           const s = await liveAccessService.joinCheck(u, sid, "viewer");
//           if (s.mode !== "control") return; // a view-only session can never be upgraded
//         }
//         await liveAccessService.recordControl(
//           sid,
//           {
//             type: role === "viewer" ? "support" : "client",
//             id: u.id,
//             name: u.name,
//           },
//           rule.event,
//         );
//         socket
//           .to(rooms.live(sid))
//           .emit("live:control", {
//             sessionId: sid,
//             action: String(action),
//             from: role,
//           });
//       }),
//     );

//     socket.on(
//       "live:leave",
//       safe(({ sessionId }) => {
//         const sid = String(sessionId || "");
//         if (liveRoles[sid]) {
//           socket
//             .to(rooms.live(sid))
//             .emit("live:peer", {
//               sessionId: sid,
//               role: liveRoles[sid],
//               event: "left",
//             });
//           socket.leave(rooms.live(sid));
//           delete liveRoles[sid];
//         }
//       }),
//     );

//     socket.on("disconnecting", () => {
//       for (const sid of Object.keys(liveRoles)) {
//         socket
//           .to(rooms.live(sid))
//           .emit("live:peer", {
//             sessionId: sid,
//             role: liveRoles[sid],
//             event: "left",
//           });
//       }
//     });
//   });

//   setRealtimeServer(io);
//   logger.info("[realtime] Socket.IO ready");
//   return io;
// }

import type { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { verifyAuthToken } from "../utils/jwt";
import { getUserAuthState } from "../utils/userAuthCache";
import userSessionService from "./userSession.service";
import supportService from "./support.service";
import liveAccessService from "./liveAccess.service";
import supportDirectory from "./supportDirectory.service";
import { SUPPORT_STAFF_ROLES } from "../constants/support.constants";
import { rooms, setRealtimeServer } from "./realTimeBus";
import logger from "../config/logger.config";

interface SockUser {
  id: string;
  tenantId: string | null;
  role: string;
  locationIds: string[];
  isStaff: boolean;
  name: string;
}

/** A tiny per-socket limiter so one noisy browser cannot flood the server. */
function limiter(max: number, perMs: number) {
  let n = 0;
  let t = Date.now();
  return () => {
    const now = Date.now();
    if (now - t > perMs) {
      t = now;
      n = 0;
    }
    return ++n <= max;
  };
}

/**
 * Live Chat + live-session signalling over Socket.IO.
 *
 * Security model:
 *  - the SAME login token as the REST API (checked on connect: active user,
 *    token version, session);
 *  - a ticket room is joined only after the normal ticket-visibility check;
 *  - events carry ids only (never message text) - the screen re-fetches
 *    through the permission-checked REST API;
 *  - stream rooms are joined only by the two people allowed in that session.
 * If sockets are unreachable the screens quietly fall back to polling.
 */
export async function initRealtime(httpServer: HttpServer): Promise<Server> {
  const origins = (process.env.CORS_ORIGINS || "http://localhost:3000").split(
    ",",
  );
  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: { origin: origins, credentials: true },
    // Railway's proxy closes idle connections - ping before that happens.
    pingInterval: 20_000,
    pingTimeout: 20_000,
    maxHttpBufferSize: 64 * 1024,
    transports: ["websocket", "polling"],
  });

  if (process.env.SOCKET_REDIS === "on") {
    try {
      const { createAdapter } = await import("@socket.io/redis-adapter");
      const Redis = (await import("ioredis")).default;
      const url = process.env.REDIS_URL || "redis://127.0.0.1:6379";
      const pub = new Redis(url);
      const sub = pub.duplicate();
      pub.on("error", () => undefined);
      sub.on("error", () => undefined);
      io.adapter(createAdapter(pub, sub));
      logger.info("[realtime] Redis adapter on");
    } catch (err) {
      logger.warn(
        `[realtime] Redis adapter requested but not available: ${(err as Error).message}`,
      );
    }
  }

  io.use(async (socket, next) => {
    try {
      const token = String(socket.handshake.auth?.token || "");
      if (!token) return next(new Error("unauthorized"));
      const payload = verifyAuthToken(token);
      if (process.env.AUTH_USER_CHECK !== "off") {
        const st = await getUserAuthState(payload.sub);
        if (!st || !st.isActive || (payload.tv ?? 0) !== st.tokenVersion)
          return next(new Error("unauthorized"));
      }
      if (payload.sid && userSessionService.enabled()) {
        const r = await userSessionService.check(payload.sid, {
          userId: payload.sub,
          role: payload.role,
          kioskLocked: payload.kioskLocked,
        });
        if (!r.ok) return next(new Error("unauthorized"));
      }
      const isStaff = (SUPPORT_STAFF_ROLES as readonly string[]).includes(
        payload.role,
      );
      const name = await supportDirectory
        .getUserName(payload.sub)
        .catch(() => "User");
      socket.data.user = {
        id: payload.sub,
        tenantId: payload.tenantId ?? null,
        role: payload.role,
        locationIds: payload.locationIds ?? [],
        isStaff,
        name,
      } as SockUser;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const u = socket.data.user as SockUser;
    socket.join(rooms.user(u.id));
    if (u.tenantId && !u.isStaff) socket.join(rooms.tenant(u.tenantId));
    if (u.isStaff) socket.join(rooms.staffInbox());
    const allow = limiter(40, 5000);
    const liveRoles: Record<string, "viewer" | "sharer"> = {};

    const safe =
      (fn: (data: any, ack?: (r: any) => void) => Promise<void> | void) =>
      async (data: any, ack?: (r: any) => void) => {
        try {
          if (!allow()) return ack?.({ ok: false, error: "Slow down." });
          await fn(data || {}, ack);
        } catch (err) {
          ack?.({
            ok: false,
            error: (err as Error)?.message || "Something went wrong.",
          });
        }
      };

    /* ---------------- ticket rooms ---------------- */
    socket.on(
      "ticket:join",
      safe(async ({ ticketId }, ack) => {
        const id = String(ticketId || "");
        if (!id) throw new Error("Missing ticket");
        if (u.isStaff) {
          await supportService.ticketForStaff(id);
          socket.join(rooms.ticket(id));
          socket.join(rooms.ticketStaff(id));
        } else {
          if (!u.tenantId) throw new Error("No access");
          await supportService.visibleTicketForClient(
            {
              id: u.id,
              tenantId: u.tenantId,
              role: u.role,
              locationIds: u.locationIds,
            },
            id,
          );
          socket.join(rooms.ticket(id));
        }
        ack?.({ ok: true });
      }),
    );
    socket.on(
      "ticket:leave",
      safe(({ ticketId }) => {
        const id = String(ticketId || "");
        socket.leave(rooms.ticket(id));
        socket.leave(rooms.ticketStaff(id));
      }),
    );

    socket.on(
      "typing",
      safe(({ ticketId, on, internal }) => {
        const id = String(ticketId || "");
        if (!socket.rooms.has(rooms.ticket(id))) return;
        const target =
          u.isStaff && internal ? rooms.ticketStaff(id) : rooms.ticket(id);
        socket
          .to(target)
          .emit("typing", {
            ticketId: id,
            by: u.isStaff ? "support" : "client",
            name: u.name,
            on: !!on,
            internal: !!internal,
          });
      }),
    );

    socket.on(
      "seen",
      safe(async ({ ticketId }) => {
        const id = String(ticketId || "");
        if (!socket.rooms.has(rooms.ticket(id))) return;
        const side = u.isStaff ? "support" : "client";
        const at = await supportService.markSeen(side, id);
        if (at)
          socket
            .to(rooms.ticket(id))
            .emit("seen", { ticketId: id, by: side, at });
      }),
    );

    /* ---------------- live session (screen view) ---------------- */
    socket.on(
      "live:join",
      safe(async ({ sessionId, as }, ack) => {
        const sid = String(sessionId || "");
        const role = as === "viewer" ? "viewer" : "sharer";
        await liveAccessService.joinCheck(u, sid, role);
        socket.join(rooms.live(sid));
        liveRoles[sid] = role;
        socket
          .to(rooms.live(sid))
          .emit("live:peer", { sessionId: sid, role, event: "joined" });
        const peers = (await io.in(rooms.live(sid)).fetchSockets())
          .map((s) => (s.data as any).liveRole?.[sid])
          .filter(Boolean);
        ack?.({ ok: true, peers });
      }),
    );
    // keep the role discoverable on the socket for fetchSockets()
    socket.data.liveRole = liveRoles;

    socket.on(
      "live:signal",
      safe(({ sessionId, data }) => {
        const sid = String(sessionId || "");
        if (!socket.rooms.has(rooms.live(sid)) || !liveRoles[sid]) return;
        if (JSON.stringify(data ?? "").length > 32_000) return;
        socket
          .to(rooms.live(sid))
          .emit("live:signal", { sessionId: sid, from: liveRoles[sid], data });
      }),
    );

    socket.on(
      "live:control",
      safe(async ({ sessionId, action }) => {
        const sid = String(sessionId || "");
        const role = liveRoles[sid];
        if (!role || !socket.rooms.has(rooms.live(sid))) return;
        const map: Record<
          string,
          { by: "viewer" | "sharer" | "any"; event: any }
        > = {
          request: { by: "viewer", event: "control_requested" },
          grant: { by: "sharer", event: "control_granted" },
          deny: { by: "sharer", event: "control_denied" },
          revoke: { by: "any", event: "control_revoked" },
          "extend-ask": { by: "viewer", event: "extension_requested" },
        };
        const rule = map[String(action)];
        if (!rule || (rule.by !== "any" && rule.by !== role)) return;
        if (action === "request") {
          const s = await liveAccessService.joinCheck(u, sid, "viewer");
          if (s.mode !== "control") return; // a view-only session can never be upgraded
        }
        await liveAccessService.recordControl(
          sid,
          {
            type: role === "viewer" ? "support" : "client",
            id: u.id,
            name: u.name,
          },
          rule.event,
        );
        socket
          .to(rooms.live(sid))
          .emit("live:control", {
            sessionId: sid,
            action: String(action),
            from: role,
          });
      }),
    );

    socket.on(
      "live:leave",
      safe(({ sessionId }) => {
        const sid = String(sessionId || "");
        if (liveRoles[sid]) {
          socket
            .to(rooms.live(sid))
            .emit("live:peer", {
              sessionId: sid,
              role: liveRoles[sid],
              event: "left",
            });
          socket.leave(rooms.live(sid));
          delete liveRoles[sid];
        }
      }),
    );

    socket.on("disconnecting", () => {
      for (const sid of Object.keys(liveRoles)) {
        socket
          .to(rooms.live(sid))
          .emit("live:peer", {
            sessionId: sid,
            role: liveRoles[sid],
            event: "left",
          });
      }
    });
  });

  setRealtimeServer(io);
  logger.info("[realtime] Socket.IO ready");
  return io;
}

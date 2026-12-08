import type { Server } from "socket.io";

/**
 * A tiny holder for the Socket.IO server. Services call these helpers to
 * announce "something changed" - they never import the socket code itself
 * (that would make a circle). Every helper is best-effort: if the socket
 * server is off or a client is offline, nothing happens and nothing breaks;
 * the screens fall back to their slow polling.
 *
 * IMPORTANT: events carry only ids and a "kind" - never message text, file
 * names or secrets. The screen reacts by re-fetching through the normal,
 * permission-checked API.
 */
let io: Server | null = null;

export function setRealtimeServer(server: Server | null) {
  io = server;
}
export function realtimeOn(): boolean {
  return io !== null;
}

function emit(
  rooms: string[],
  event: string,
  payload: Record<string, unknown>,
) {
  if (!io || !rooms.length) return;
  try {
    let op = io.to(rooms[0]);
    for (const r of rooms.slice(1)) op = op.to(r);
    op.emit(event, payload);
  } catch {
    /* never let a notification hint break a real request */
  }
}

export const rooms = {
  ticket: (id: string) => `ticket:${id}`,
  ticketStaff: (id: string) => `ticket:${id}:staff`,
  user: (id: string) => `user:${id}`,
  tenant: (id: string) => `tenant:${id}`,
  staffInbox: () => "staff:inbox",
  live: (id: string) => `live:${id}`,
};

/** A ticket changed. internal=true -> only the support team's screens hear it. */
export function emitTicketChanged(
  ticketId: string,
  kind: "message" | "status" | "files" | "secrets" | "live" | "meta",
  opts: { internal?: boolean } = {},
) {
  emit(
    [opts.internal ? rooms.ticketStaff(ticketId) : rooms.ticket(ticketId)],
    "ticket:changed",
    { ticketId, kind },
  );
  emit([rooms.staffInbox()], "inbox:changed", { ticketId, kind });
}

/** The bell: tell these people to re-check their notifications. */
export function emitNotifyUsers(userIds: string[]) {
  for (const id of new Set(userIds)) emit([rooms.user(id)], "notify:new", {});
}

/** A live-access session changed (requested / approved / started / ended...). */
export function emitLiveChanged(s: {
  id: string;
  ticketId: string | null;
  tenantId: string;
  requestedBy: string;
  status: string;
}) {
  const targets = [rooms.tenant(s.tenantId), rooms.user(s.requestedBy)];
  if (s.ticketId) targets.push(rooms.ticket(s.ticketId));
  emit(targets, "live:changed", {
    sessionId: s.id,
    ticketId: s.ticketId,
    status: s.status,
  });
  if (
    ["ended", "revoked", "expired", "cancelled", "declined"].includes(s.status)
  ) {
    emit([rooms.live(s.id)], "live:ended", {
      sessionId: s.id,
      status: s.status,
    });
    closeLiveRoom(s.id);
  }
  if (s.ticketId)
    emit([rooms.staffInbox()], "inbox:changed", {
      ticketId: s.ticketId,
      kind: "live",
    });
}

/** Support pressed Start: the client's screen shows "Share my screen". */
export function emitLiveStaffReady(
  s: { id: string; ticketId: string | null; tenantId: string },
  staffName: string,
) {
  const targets = [rooms.tenant(s.tenantId)];
  if (s.ticketId) targets.push(rooms.ticket(s.ticketId));
  emit(targets, "live:staff-ready", {
    sessionId: s.id,
    ticketId: s.ticketId,
    by: staffName,
  });
}

/** Take everyone out of a stream room once its session is over. */
export function closeLiveRoom(sessionId: string) {
  if (!io) return;
  try {
    io.in(rooms.live(sessionId)).socketsLeave(rooms.live(sessionId));
  } catch {
    /* ignore */
  }
}

// /**
//  * Support Center (Batch 1) - shared constants.
//  * One place for categories / statuses / limits / notification events so the
//  * API, the emails and the screens all say the same thing.
//  */

// export const TICKET_CATEGORIES = [
//   "billing",
//   "hardware",
//   "bug",
//   "how_to",
//   "other",
// ] as const;
// export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

// export const TICKET_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
// export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

// export const TICKET_STATUSES = [
//   "open",
//   "in_progress",
//   "waiting_on_client",
//   "resolved",
//   "closed",
// ] as const;
// export type TicketStatus = (typeof TICKET_STATUSES)[number];

// /** Tickets that still need attention (used for counters). */
// export const ACTIVE_TICKET_STATUSES: TicketStatus[] = [
//   "open",
//   "in_progress",
//   "waiting_on_client",
// ];

// /** Platform roles that work in the Support Inbox. */
// export const SUPPORT_STAFF_ROLES = [
//   "platform_admin",
//   "support_l2",
//   "support_l1",
// ] as const;

// /** Roles allowed to ask for live access, and to take control later. */
// export const LIVE_ACCESS_REQUEST_ROLES = [
//   "platform_admin",
//   "support_l2",
// ] as const;

// // ---- attachments (private storage) ----
// export const MAX_FILES_PER_UPLOAD = 5;
// export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB each
// export const ALLOWED_FILE_MIME = [
//   "image/jpeg",
//   "image/png",
//   "image/webp",
//   "image/gif",
//   "application/pdf",
// ];
// export const SUPPORT_FILES_PREFIX = "support-files";

// // ---- live access ----
// export const LIVE_REQUEST_VALID_MINUTES = 30; // how long a request waits
// export const LIVE_DURATION_CHOICES = [15, 30, 60] as const;
// export const LIVE_DEFAULT_MINUTES = 30;

// // ---- notifications ----
// export type NotificationAudience = "client" | "support";

// export interface NotificationEventDef {
//   key: string;
//   label: string;
//   audience: NotificationAudience;
//   /** Sent by email as well (still subject to the user's own switch). */
//   emailDefault: boolean;
// }

// export const NOTIFICATION_EVENTS: NotificationEventDef[] = [
//   // for the client's staff
//   {
//     key: "ticket.support_replied",
//     label: "Support replied to your ticket",
//     audience: "client",
//     emailDefault: true,
//   },
//   {
//     key: "ticket.status_changed",
//     label: "Your ticket status changed",
//     audience: "client",
//     emailDefault: false,
//   },
//   {
//     key: "ticket.resolved",
//     label: "Your ticket was resolved",
//     audience: "client",
//     emailDefault: true,
//   },
//   {
//     key: "ticket.assigned_to_support",
//     label: "A support agent picked up your ticket",
//     audience: "client",
//     emailDefault: false,
//   },
//   {
//     key: "ticket.waiting_reminder",
//     label: "Support is waiting for your reply",
//     audience: "client",
//     emailDefault: false,
//   },
//   {
//     key: "live.requested",
//     label: "Support asks for live access",
//     audience: "client",
//     emailDefault: true,
//   },
//   {
//     key: "live.started",
//     label: "A live support session started",
//     audience: "client",
//     emailDefault: false,
//   },
//   {
//     key: "live.ended",
//     label: "A live support session ended",
//     audience: "client",
//     emailDefault: false,
//   },
//   // for the platform / support team
//   {
//     key: "ticket.created",
//     label: "New ticket from a client",
//     audience: "support",
//     emailDefault: true,
//   },
//   {
//     key: "ticket.client_replied",
//     label: "Client replied on a ticket",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "ticket.assigned_to_me",
//     label: "A ticket was assigned to you",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "ticket.reopened",
//     label: "A closed ticket was reopened",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "ticket.overdue",
//     label: "A ticket has had no reply for too long",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "ticket.mentioned",
//     label: "You were mentioned in an internal note",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "live.approved",
//     label: "Live access was approved",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "live.declined",
//     label: "Live access was declined",
//     audience: "support",
//     emailDefault: false,
//   },
//   {
//     key: "live.client_ended",
//     label: "The client ended a live session",
//     audience: "support",
//     emailDefault: false,
//   },
// ];

// export const NOTIFICATION_EVENT_KEYS = new Set(
//   NOTIFICATION_EVENTS.map((e) => e.key),
// );

// /** A ticket with no support reply for this long counts as overdue. */
// export const OVERDUE_HOURS: Record<string, number> = {
//   urgent: 2,
//   high: 8,
//   normal: 24,
//   low: 72,
// };

/**
 * Support Center (Batch 1) - shared constants.
 * One place for categories / statuses / limits / notification events so the
 * API, the emails and the screens all say the same thing.
 */

export const TICKET_CATEGORIES = [
  "billing",
  "hardware",
  "bug",
  "how_to",
  "other",
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "waiting_on_client",
  "resolved",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

/** Tickets that still need attention (used for counters). */
export const ACTIVE_TICKET_STATUSES: TicketStatus[] = [
  "open",
  "in_progress",
  "waiting_on_client",
];

/** Platform roles that work in the Support Inbox. */
export const SUPPORT_STAFF_ROLES = [
  "platform_admin",
  "support_l2",
  "support_l1",
] as const;

/** Roles allowed to ask for live access, and to take control later. */
export const LIVE_ACCESS_REQUEST_ROLES = [
  "platform_admin",
  "support_l2",
] as const;

// ---- attachments (private storage) ----
export const MAX_FILES_PER_UPLOAD = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB each
export const ALLOWED_FILE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];
export const SUPPORT_FILES_PREFIX = "support-files";

// ---- live access ----
export const LIVE_REQUEST_VALID_MINUTES = 30; // how long a request waits
export const LIVE_DURATION_CHOICES = [15, 30, 60, 120, 240] as const;
export const LIVE_EXTEND_CHOICES = [15, 30, 60] as const; // the client can add time while a session runs
export const LIVE_MAX_TOTAL_MINUTES = 480; // one session never runs longer than 8 hours in total
export const LIVE_DEFAULT_MINUTES = 30;

// ---- notifications ----
export type NotificationAudience = "client" | "support";

export interface NotificationEventDef {
  key: string;
  label: string;
  audience: NotificationAudience;
  /** Sent by email as well (still subject to the user's own switch). */
  emailDefault: boolean;
}

export const NOTIFICATION_EVENTS: NotificationEventDef[] = [
  // for the client's staff
  {
    key: "ticket.support_replied",
    label: "Support replied to your ticket",
    audience: "client",
    emailDefault: true,
  },
  {
    key: "ticket.status_changed",
    label: "Your ticket status changed",
    audience: "client",
    emailDefault: false,
  },
  {
    key: "ticket.resolved",
    label: "Your ticket was resolved",
    audience: "client",
    emailDefault: true,
  },
  {
    key: "ticket.assigned_to_support",
    label: "A support agent picked up your ticket",
    audience: "client",
    emailDefault: false,
  },
  {
    key: "ticket.waiting_reminder",
    label: "Support is waiting for your reply",
    audience: "client",
    emailDefault: false,
  },
  {
    key: "live.requested",
    label: "Support asks for live access",
    audience: "client",
    emailDefault: true,
  },
  {
    key: "live.started",
    label: "A live support session started",
    audience: "client",
    emailDefault: false,
  },
  {
    key: "live.ended",
    label: "A live support session ended",
    audience: "client",
    emailDefault: false,
  },
  // for the platform / support team
  {
    key: "ticket.created",
    label: "New ticket from a client",
    audience: "support",
    emailDefault: true,
  },
  {
    key: "ticket.client_replied",
    label: "Client replied on a ticket",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "ticket.assigned_to_me",
    label: "A ticket was assigned to you",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "ticket.reopened",
    label: "A closed ticket was reopened",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "ticket.overdue",
    label: "A ticket has had no reply for too long",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "ticket.mentioned",
    label: "You were mentioned in an internal note",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "live.approved",
    label: "Live access was approved",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "live.declined",
    label: "Live access was declined",
    audience: "support",
    emailDefault: false,
  },
  {
    key: "live.client_ended",
    label: "The client ended a live session",
    audience: "support",
    emailDefault: false,
  },
];

export const NOTIFICATION_EVENT_KEYS = new Set(
  NOTIFICATION_EVENTS.map((e) => e.key),
);

/** A ticket with no support reply for this long counts as overdue. */
export const OVERDUE_HOURS: Record<string, number> = {
  urgent: 2,
  high: 8,
  normal: 24,
  low: 72,
};

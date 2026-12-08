import crypto from "crypto";
import { Op } from "sequelize";
import SupportSecret from "../db/models/supportSecret";
import supportAudit from "./supportAudit.service";
import notificationService from "./notification.service";
import supportDirectory from "./supportDirectory.service";
import { emitTicketChanged } from "./realTimeBus";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";
import SupportTicket from "../db/models/supportTicket";

export const SECRET_EXPIRY_CHOICES_HOURS = [1, 24, 72, 168] as const;
const MAX_VALUE = 2000;

export type SecretSide = "support" | "client";
export interface SecretActor {
  side: SecretSide;
  id: string;
  /** Resolved by the caller: the ticket this actor is allowed to see. */
  ticket: SupportTicket;
}

let warned = false;
function key(): Buffer {
  const raw = process.env.SUPPORT_SECRET_KEY || process.env.JWT_SECRET || "";
  if (!process.env.SUPPORT_SECRET_KEY && !warned) {
    warned = true;
    console.warn(
      "[support-secret] SUPPORT_SECRET_KEY is not set - deriving the key from JWT_SECRET. Set a dedicated key in production.",
    );
  }
  if (!raw)
    throw new BadRequestError(
      "Secure sharing is not configured on this server.",
    );
  return crypto
    .createHash("sha256")
    .update(`gameon-support-secret:${raw}`)
    .digest();
}

function encrypt(plain: string) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return {
    ciphertext: enc.toString("base64"),
    iv: iv.toString("base64"),
    authTag: c.getAuthTag().toString("base64"),
  };
}
function decrypt(row: { ciphertext: string; iv: string; authTag: string }) {
  const d = crypto.createDecipheriv(
    "aes-256-gcm",
    key(),
    Buffer.from(row.iv, "base64"),
  );
  d.setAuthTag(Buffer.from(row.authTag, "base64"));
  return Buffer.concat([
    d.update(Buffer.from(row.ciphertext, "base64")),
    d.final(),
  ]).toString("utf8");
}

const clip = (s: unknown, n: number) =>
  typeof s === "string" ? s.trim().slice(0, n) : "";

/**
 * Secure Secret - share a licence key / password the safe way.
 *  - stored encrypted (AES-256-GCM), never in the chat text, never in emails
 *  - the OTHER side reveals it ONCE; the moment it is shown, the stored copy is wiped
 *  - it expires on its own (1h / 1 day / 3 days / 7 days) and the sender can take it back
 *  - the list never carries values; every create / reveal / revoke is audited
 */
class SupportSecretService {
  private ser(s: SupportSecret, side: SecretSide, userId: string) {
    const expired = s.status === "active" && s.expiresAt.getTime() < Date.now();
    const status = expired ? "expired" : s.status;
    const mine = (s.direction === "support_to_client") === (side === "support");
    return {
      id: s.id,
      label: s.label,
      direction: s.direction,
      status,
      expiresAt: s.expiresAt,
      createdByName: s.createdByName,
      createdAt: s.createdAt,
      revealedAt: s.revealedAt,
      revealedByName: s.revealedByName,
      // "mine" = this side sent it. Only the OTHER side can reveal; only the sender can take it back.
      sentByMe: mine,
      canReveal: !mine && status === "active",
      canRevoke:
        mine &&
        status === "active" &&
        (side === "support" ? true : s.createdBy === userId),
    };
  }

  async list(a: SecretActor) {
    const rows = await SupportSecret.findAll({
      where: { ticketId: a.ticket.id },
      order: [["createdAt", "DESC"]],
      limit: 30,
    });
    return rows.map((r) => this.ser(r, a.side, a.id));
  }

  async create(a: SecretActor, input: any) {
    const label = clip(input.label, 120);
    const value = typeof input.value === "string" ? input.value : "";
    if (label.length < 2)
      throw new BadRequestError(
        'Give it a short name, for example "Licence key".',
      );
    if (!value.trim()) throw new BadRequestError("Enter the secret to share.");
    if (value.length > MAX_VALUE)
      throw new BadRequestError(
        `The secret is too long (max ${MAX_VALUE} characters).`,
      );
    if (a.ticket.status === "closed")
      throw new BadRequestError("This ticket is closed.");
    const hours = (SECRET_EXPIRY_CHOICES_HOURS as readonly number[]).includes(
      Number(input.expiresInHours),
    )
      ? Number(input.expiresInHours)
      : 24;
    const name = await supportDirectory.getUserName(a.id);
    const row = await SupportSecret.create({
      tenantId: a.ticket.tenantId,
      ticketId: a.ticket.id,
      direction:
        a.side === "support" ? "support_to_client" : "client_to_support",
      label,
      ...encrypt(value),
      status: "active",
      expiresAt: new Date(Date.now() + hours * 3_600_000),
      createdBy: a.id,
      createdByName: name,
    });
    await supportAudit.record({
      tenantId: a.ticket.tenantId,
      ticketId: a.ticket.id,
      actorType: a.side,
      actorId: a.id,
      actorName: name,
      action: "secret_shared",
      subjectType: "secret",
      subjectId: row.id,
      detail: { label, expiresInHours: hours },
    });
    await this.notifyOtherSide(a, name, label);
    emitTicketChanged(a.ticket.id, "secrets");
    return this.ser(row, a.side, a.id);
  }

  private async notifyOtherSide(a: SecretActor, name: string, label: string) {
    const t = a.ticket;
    if (a.side === "support") {
      const ids = new Set<string>([t.createdBy]);
      for (const id of await supportDirectory.getBranchTicketViewerIds(
        t.tenantId,
        t.locationId,
      ))
        ids.add(id);
      await notificationService.notify({
        userIds: [...ids],
        tenantId: t.tenantId,
        eventKey: "ticket.support_replied",
        title: "Support shared a secure item with you",
        body: `Open the ticket to reveal "${label}". It can be viewed only once.`,
        link: `/app/support/${t.id}`,
        entityType: "ticket",
        entityId: t.id,
      });
    } else {
      await notificationService.notify({
        userIds: t.assignedTo
          ? [t.assignedTo]
          : await notificationService.supportStaffIds(),
        tenantId: null,
        eventKey: "ticket.client_replied",
        title: "Client shared a secure item",
        body: `${name} shared "${label}". It can be viewed only once.`,
        link: `/platform/support/${t.id}`,
        entityType: "ticket",
        entityId: t.id,
      });
    }
  }

  /** Show the value ONCE to the other side, then wipe it. */
  async reveal(a: SecretActor, secretId: string) {
    const row = await SupportSecret.findOne({
      where: { id: secretId, ticketId: a.ticket.id },
    });
    if (!row) throw new NotFoundError("Secure item not found");
    const sentByMe =
      (row.direction === "support_to_client") === (a.side === "support");
    if (sentByMe)
      throw new ForbiddenError(
        "You sent this item - only the other side can open it.",
      );
    const name = await supportDirectory.getUserName(a.id);

    // Atomic claim: only one request can ever flip active -> revealed.
    const [claimed] = await SupportSecret.update(
      {
        status: "revealed",
        revealedAt: new Date(),
        revealedBy: a.id,
        revealedByName: name,
      },
      {
        where: {
          id: row.id,
          status: "active",
          expiresAt: { [Op.gt]: new Date() },
        },
      },
    );
    if (!claimed) {
      const fresh = await SupportSecret.findByPk(row.id);
      const why =
        fresh?.status === "revealed"
          ? "This item was already opened. Ask the sender to share it again."
          : fresh?.status === "revoked"
            ? "The sender took this item back."
            : "This item has expired. Ask the sender to share it again.";
      throw new BadRequestError(why);
    }
    let value: string;
    try {
      value = decrypt({
        ciphertext: row.ciphertext || "",
        iv: row.iv || "",
        authTag: row.authTag || "",
      });
    } catch {
      throw new BadRequestError(
        "This item could not be opened. Ask the sender to share it again.",
      );
    } finally {
      await SupportSecret.update(
        { ciphertext: null, iv: null, authTag: null },
        { where: { id: row.id } },
      );
    }
    await supportAudit.record({
      tenantId: a.ticket.tenantId,
      ticketId: a.ticket.id,
      actorType: a.side,
      actorId: a.id,
      actorName: name,
      action: "secret_revealed",
      subjectType: "secret",
      subjectId: row.id,
      detail: { label: row.label },
    });
    emitTicketChanged(a.ticket.id, "secrets");
    return { id: row.id, label: row.label, value };
  }

  async revoke(a: SecretActor, secretId: string) {
    const row = await SupportSecret.findOne({
      where: { id: secretId, ticketId: a.ticket.id },
    });
    if (!row) throw new NotFoundError("Secure item not found");
    const sentByMe =
      (row.direction === "support_to_client") === (a.side === "support");
    if (!sentByMe)
      throw new ForbiddenError("Only the sender can take this back.");
    if (a.side === "client" && row.createdBy !== a.id)
      throw new ForbiddenError(
        "Only the person who shared it can take it back.",
      );
    const [n] = await SupportSecret.update(
      {
        status: "revoked",
        revokedAt: new Date(),
        ciphertext: null,
        iv: null,
        authTag: null,
      },
      { where: { id: row.id, status: "active" } },
    );
    if (!n)
      throw new BadRequestError("This item is no longer waiting to be opened.");
    const name = await supportDirectory.getUserName(a.id);
    await supportAudit.record({
      tenantId: a.ticket.tenantId,
      ticketId: a.ticket.id,
      actorType: a.side,
      actorId: a.id,
      actorName: name,
      action: "secret_revoked",
      subjectType: "secret",
      subjectId: row.id,
      detail: { label: row.label },
    });
    emitTicketChanged(a.ticket.id, "secrets");
    return { id: row.id, revoked: true };
  }

  /** Housekeeping: wipe anything past its time, so nothing sensitive lingers. */
  async expireDue(): Promise<number> {
    const [n] = await SupportSecret.update(
      { status: "expired", ciphertext: null, iv: null, authTag: null },
      { where: { status: "active", expiresAt: { [Op.lt]: new Date() } } },
    );
    return n;
  }
}

export default new SupportSecretService();

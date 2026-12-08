// import { Op } from "sequelize";
// import Notification from "../db/models/notification";
// import NotificationPreference from "../db/models/notificationPreference";
// import {
//   NOTIFICATION_EVENTS,
//   NOTIFICATION_EVENT_KEYS,
//   NotificationAudience,
// } from "../constants/support.constants";
// import supportEmailService from "./supportEmail.service";
// import supportDirectory from "./supportDirectory.service"
// import { BadRequestError } from "../utils/errors/app.error";

// export interface NotifyInput {
//   userIds: string[];
//   tenantId: string | null;
//   eventKey: string;
//   title: string;
//   body?: string | null;
//   link?: string | null;
//   entityType?: string | null;
//   entityId?: string | null;
//   /** Also send an email (to the tenant billing e-mail / support team inbox). */
//   email?: { to: string[]; ctaLabel?: string; ctaUrl?: string } | null;
// }

// class NotificationService {
//   /**
//    * Create bell notifications (respecting each user's in-app switch) and
//    * optionally one email. Never throws - a notification problem must never
//    * break the ticket / live-access action that triggered it.
//    */
//   async notify(input: NotifyInput): Promise<void> {
//     try {
//       const userIds = Array.from(new Set(input.userIds.filter(Boolean)));
//       if (userIds.length) {
//         const prefs = await NotificationPreference.findAll({
//           where: { userId: { [Op.in]: userIds }, eventKey: input.eventKey },
//         });
//         const off = new Set(prefs.filter((p) => !p.inApp).map((p) => p.userId));
//         const rows = userIds
//           .filter((id) => !off.has(id))
//           .map((userId) => ({
//             tenantId: input.tenantId,
//             userId,
//             eventKey: input.eventKey,
//             title: input.title.slice(0, 160),
//             body: input.body ? input.body.slice(0, 400) : null,
//             link: input.link ?? null,
//             entityType: input.entityType ?? null,
//             entityId: input.entityId ?? null,
//           }));
//         if (rows.length) await Notification.bulkCreate(rows);
//       }

//       const def = NOTIFICATION_EVENTS.find((e) => e.key === input.eventKey);
//       if (input.email && def?.emailDefault && input.email.to.length) {
//         // If an owner / team member switched e-mail off for this event, respect it.
//         const offEmail = await NotificationPreference.count({
//           where: {
//             userId: { [Op.in]: userIds },
//             eventKey: input.eventKey,
//             email: false,
//           },
//         });
//         if (offEmail === 0 || offEmail < userIds.length) {
//           await supportEmailService.send(input.email.to, {
//             title: input.title,
//             body: input.body,
//             ctaLabel: input.email.ctaLabel,
//             ctaUrl: input.email.ctaUrl,
//           });
//         }
//       }
//     } catch (err) {
//       console.error("[notify] failed:", (err as Error)?.message);
//     }
//   }

//   async list(
//     userId: string,
//     opts: { unreadOnly?: boolean; limit?: number; before?: string },
//   ) {
//     const limit = Math.min(Math.max(Number(opts.limit) || 20, 1), 50);
//     const where: any = { userId };
//     if (opts.unreadOnly) where.isRead = false;
//     if (opts.before) {
//       const d = new Date(opts.before);
//       if (!isNaN(d.getTime())) where.createdAt = { [Op.lt]: d };
//     }
//     const rows = await Notification.findAll({
//       where,
//       order: [["createdAt", "DESC"]],
//       limit,
//     });
//     return rows.map((r) => r.toJSON());
//   }

//   async unreadCount(userId: string): Promise<number> {
//     return Notification.count({ where: { userId, isRead: false } });
//   }

//   async markRead(userId: string, ids: string[]) {
//     if (!ids.length) return { updated: 0 };
//     const [updated] = await Notification.update(
//       { isRead: true, readAt: new Date() },
//       { where: { userId, id: { [Op.in]: ids }, isRead: false } },
//     );
//     return { updated };
//   }

//   async markAllRead(userId: string) {
//     const [updated] = await Notification.update(
//       { isRead: true, readAt: new Date() },
//       { where: { userId, isRead: false } },
//     );
//     return { updated };
//   }

//   async getPreferences(userId: string, audience: NotificationAudience) {
//     const saved = await NotificationPreference.findAll({ where: { userId } });
//     const byKey = new Map(saved.map((p) => [p.eventKey, p]));
//     return NOTIFICATION_EVENTS.filter((e) => e.audience === audience).map(
//       (e) => ({
//         key: e.key,
//         label: e.label,
//         canEmail: e.emailDefault,
//         inApp: byKey.get(e.key)?.inApp ?? true,
//         email: e.emailDefault ? (byKey.get(e.key)?.email ?? true) : false,
//       }),
//     );
//   }

//   async setPreferences(
//     userId: string,
//     audience: NotificationAudience,
//     items: { key: string; inApp?: boolean; email?: boolean }[],
//   ) {
//     const allowed = new Set(
//       NOTIFICATION_EVENTS.filter((e) => e.audience === audience).map(
//         (e) => e.key,
//       ),
//     );
//     for (const it of items) {
//       if (!NOTIFICATION_EVENT_KEYS.has(it.key) || !allowed.has(it.key)) {
//         throw new BadRequestError(`Unknown notification: ${it.key}`);
//       }
//       const existing = await NotificationPreference.findOne({
//         where: { userId, eventKey: it.key },
//       });
//       const patch = {
//         inApp: it.inApp ?? existing?.inApp ?? true,
//         email: it.email ?? existing?.email ?? true,
//       };
//       if (existing) await existing.update(patch);
//       else
//         await NotificationPreference.create({
//           userId,
//           eventKey: it.key,
//           ...patch,
//         });
//     }
//     return this.getPreferences(userId, audience);
//   }

//   /** Staff of the support team (for "new ticket" style alerts). */
//   async supportStaffIds(): Promise<string[]> {
//     return (await supportDirectory.getSupportStaff()).map((s) => s.id);
//   }
// }

// export default new NotificationService();

import { Op } from "sequelize";
import Notification from "../db/models/notification";
import { emitNotifyUsers } from "./realTimeBus";
import NotificationPreference from "../db/models/notificationPreference";
import {
  NOTIFICATION_EVENTS,
  NOTIFICATION_EVENT_KEYS,
  NotificationAudience,
} from "../constants/support.constants";
import supportEmailService from "./supportEmail.service";
import supportDirectory from "./supportDirectory.service";
import { BadRequestError } from "../utils/errors/app.error";

export interface NotifyInput {
  userIds: string[];
  tenantId: string | null;
  eventKey: string;
  title: string;
  body?: string | null;
  link?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  /** Also send an email (to the tenant billing e-mail / support team inbox). */
  email?: { to: string[]; ctaLabel?: string; ctaUrl?: string } | null;
}

class NotificationService {
  /**
   * Create bell notifications (respecting each user's in-app switch) and
   * optionally one email. Never throws - a notification problem must never
   * break the ticket / live-access action that triggered it.
   */
  async notify(input: NotifyInput): Promise<void> {
    try {
      const userIds = Array.from(new Set(input.userIds.filter(Boolean)));
      if (userIds.length) {
        const prefs = await NotificationPreference.findAll({
          where: { userId: { [Op.in]: userIds }, eventKey: input.eventKey },
        });
        const off = new Set(prefs.filter((p) => !p.inApp).map((p) => p.userId));
        const rows = userIds
          .filter((id) => !off.has(id))
          .map((userId) => ({
            tenantId: input.tenantId,
            userId,
            eventKey: input.eventKey,
            title: input.title.slice(0, 160),
            body: input.body ? input.body.slice(0, 400) : null,
            link: input.link ?? null,
            entityType: input.entityType ?? null,
            entityId: input.entityId ?? null,
          }));
        if (rows.length) {
          await Notification.bulkCreate(rows);
          emitNotifyUsers(rows.map((r) => r.userId)); // the bell updates instantly
        }
      }

      const def = NOTIFICATION_EVENTS.find((e) => e.key === input.eventKey);
      if (input.email && def?.emailDefault && input.email.to.length) {
        // If an owner / team member switched e-mail off for this event, respect it.
        const offEmail = await NotificationPreference.count({
          where: {
            userId: { [Op.in]: userIds },
            eventKey: input.eventKey,
            email: false,
          },
        });
        if (offEmail === 0 || offEmail < userIds.length) {
          await supportEmailService.send(input.email.to, {
            title: input.title,
            body: input.body,
            ctaLabel: input.email.ctaLabel,
            ctaUrl: input.email.ctaUrl,
          });
        }
      }
    } catch (err) {
      console.error("[notify] failed:", (err as Error)?.message);
    }
  }

  async list(
    userId: string,
    opts: { unreadOnly?: boolean; limit?: number; before?: string },
  ) {
    const limit = Math.min(Math.max(Number(opts.limit) || 20, 1), 50);
    const where: any = { userId };
    if (opts.unreadOnly) where.isRead = false;
    if (opts.before) {
      const d = new Date(opts.before);
      if (!isNaN(d.getTime())) where.createdAt = { [Op.lt]: d };
    }
    const rows = await Notification.findAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
    });
    return rows.map((r) => r.toJSON());
  }

  async unreadCount(userId: string): Promise<number> {
    return Notification.count({ where: { userId, isRead: false } });
  }

  async markRead(userId: string, ids: string[]) {
    if (!ids.length) return { updated: 0 };
    const [updated] = await Notification.update(
      { isRead: true, readAt: new Date() },
      { where: { userId, id: { [Op.in]: ids }, isRead: false } },
    );
    return { updated };
  }

  async markAllRead(userId: string) {
    const [updated] = await Notification.update(
      { isRead: true, readAt: new Date() },
      { where: { userId, isRead: false } },
    );
    return { updated };
  }

  async getPreferences(userId: string, audience: NotificationAudience) {
    const saved = await NotificationPreference.findAll({ where: { userId } });
    const byKey = new Map(saved.map((p) => [p.eventKey, p]));
    return NOTIFICATION_EVENTS.filter((e) => e.audience === audience).map(
      (e) => ({
        key: e.key,
        label: e.label,
        canEmail: e.emailDefault,
        inApp: byKey.get(e.key)?.inApp ?? true,
        email: e.emailDefault ? (byKey.get(e.key)?.email ?? true) : false,
      }),
    );
  }

  async setPreferences(
    userId: string,
    audience: NotificationAudience,
    items: { key: string; inApp?: boolean; email?: boolean }[],
  ) {
    const allowed = new Set(
      NOTIFICATION_EVENTS.filter((e) => e.audience === audience).map(
        (e) => e.key,
      ),
    );
    for (const it of items) {
      if (!NOTIFICATION_EVENT_KEYS.has(it.key) || !allowed.has(it.key)) {
        throw new BadRequestError(`Unknown notification: ${it.key}`);
      }
      const existing = await NotificationPreference.findOne({
        where: { userId, eventKey: it.key },
      });
      const patch = {
        inApp: it.inApp ?? existing?.inApp ?? true,
        email: it.email ?? existing?.email ?? true,
      };
      if (existing) await existing.update(patch);
      else
        await NotificationPreference.create({
          userId,
          eventKey: it.key,
          ...patch,
        });
    }
    return this.getPreferences(userId, audience);
  }

  /** Staff of the support team (for "new ticket" style alerts). */
  async supportStaffIds(): Promise<string[]> {
    return (await supportDirectory.getSupportStaff()).map((s) => s.id);
  }
}

export default new NotificationService();

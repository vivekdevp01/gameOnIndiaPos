// import { Op } from "sequelize";
// import Announcement from "../db/models/announcement";
// import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
// import {
//   CreateAnnouncementDTO,
//   UpdateAnnouncementDTO,
// } from "../dto/announcement.dto";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// class AnnouncementService {
//   private assertLocationAllowed(
//     creator: CreatorContext,
//     locationId: string | null,
//   ) {
//     if (creator.role !== "tenant_super_admin") {
//       if (!locationId || !creator.locationIds.includes(locationId)) {
//         throw new ForbiddenError(
//           "You can only post announcements for your own branch",
//         );
//       }
//     }
//   }

//   async create(creator: CreatorContext, data: CreateAnnouncementDTO) {
//     const locationId = data.locationId ?? null;
//     this.assertLocationAllowed(creator, locationId);
//     return Announcement.create({
//       tenantId: creator.tenantId,
//       locationId,
//       title: data.title,
//       body: data.body,
//       type: data.type,
//       imageUrl: data.imageUrl ?? null,
//       publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
//       createdBy: creator.userId,
//     });
//   }

//   async list(creator: CreatorContext) {
//     const where: any = { tenantId: creator.tenantId };
//     if (creator.role !== "tenant_super_admin") {
//       where[Op.or as any] = [
//         { locationId: { [Op.in]: creator.locationIds } },
//         { locationId: null },
//       ];
//     }
//     return Announcement.findAll({ where, order: [["publishedAt", "DESC"]] });
//   }

//   async update(
//     creator: CreatorContext,
//     id: string,
//     data: UpdateAnnouncementDTO,
//   ) {
//     const announcement = await this.findAccessible(creator, id);
//     if (data.locationId !== undefined) {
//       this.assertLocationAllowed(creator, data.locationId);
//     }
//     await announcement.update({
//       locationId:
//         data.locationId !== undefined
//           ? data.locationId
//           : announcement.locationId,
//       title: data.title ?? announcement.title,
//       body: data.body ?? announcement.body,
//       type: data.type ?? announcement.type,
//       imageUrl:
//         data.imageUrl !== undefined ? data.imageUrl : announcement.imageUrl,
//       isActive: data.isActive ?? announcement.isActive,
//       publishedAt: data.publishedAt
//         ? new Date(data.publishedAt)
//         : announcement.publishedAt,
//     });
//     return announcement;
//   }

//   async remove(creator: CreatorContext, id: string) {
//     const announcement = await this.findAccessible(creator, id);
//     await announcement.destroy();
//   }

//   private async findAccessible(creator: CreatorContext, id: string) {
//     const announcement = await Announcement.findOne({
//       where: { id, tenantId: creator.tenantId },
//     });
//     if (!announcement) throw new NotFoundError("Announcement not found");
//     if (creator.role !== "tenant_super_admin") {
//       if (
//         announcement.locationId &&
//         !creator.locationIds.includes(announcement.locationId)
//       ) {
//         throw new ForbiddenError(
//           "You can only manage announcements for your own branch",
//         );
//       }
//     }
//     return announcement;
//   }

//   async getActiveForCustomer(tenantId: string, locationId: string) {
//     return Announcement.findAll({
//       where: {
//         tenantId,
//         isActive: true,
//         publishedAt: { [Op.lte]: new Date() },
//         [Op.or]: [{ locationId }, { locationId: null }],
//       },
//       order: [["publishedAt", "DESC"]],
//       limit: 20,
//     });
//   }
// }

// export default new AnnouncementService();

import { Op } from "sequelize";
import Announcement from "../db/models/announcement";
import Customer from "../db/models/customer";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";
import {
  CreateAnnouncementDTO,
  UpdateAnnouncementDTO,
} from "../dto/announcement.dto";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// Expo's push API accepts at most 100 messages per request and asks
// senders to stay under ~600/second. CHUNK_SIZE keeps each request
// well inside the first limit; CHUNK_DELAY_MS spaces requests out so
// even a very large branch/tenant can't approach the second one.
const CHUNK_SIZE = 100;
const CHUNK_DELAY_MS = 150;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class AnnouncementService {
  private assertLocationAllowed(
    creator: CreatorContext,
    locationId: string | null,
  ) {
    if (creator.role !== "tenant_super_admin") {
      if (!locationId || !creator.locationIds.includes(locationId)) {
        throw new ForbiddenError(
          "You can only post announcements for your own branch",
        );
      }
    }
  }

  async create(creator: CreatorContext, data: CreateAnnouncementDTO) {
    const locationId = data.locationId ?? null;
    this.assertLocationAllowed(creator, locationId);
    const announcement = await Announcement.create({
      tenantId: creator.tenantId,
      locationId,
      title: data.title,
      body: data.body,
      type: data.type,
      imageUrl: data.imageUrl ?? null,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
      createdBy: creator.userId,
    });

    // NEW - fire-and-forget: notify customers without making the
    // admin's "create announcement" request wait on however long a
    // full broadcast takes. A slow/failed push run must never surface
    // as a failure on the thing that actually succeeded (the
    // announcement itself is already saved by this point).
    this.broadcastPush(
      creator.tenantId,
      locationId,
      data.title,
      data.body,
      (announcement as any).id,
    ).catch((err) => {
      console.warn(
        "[announcement] push broadcast failed:",
        err?.message ?? err,
      );
    });

    return announcement;
  }

  // Sends a push to every customer who should see this announcement:
  // customers at the specific branch if locationId is set, or every
  // customer of the tenant if it's a tenant-wide announcement (locationId
  // null) - mirrors the same OR-condition getActiveForCustomer already
  // uses to decide who SEES an announcement, so "who gets pushed" and
  // "who sees it in-app" never disagree.
  private async broadcastPush(
    tenantId: string,
    locationId: string | null,
    title: string,
    body: string,
    announcementId: string,
  ) {
    const where: any = {
      tenantId,
      pushToken: { [Op.ne]: null },
    };
    if (locationId) {
      where.locationId = locationId;
    }

    const customers = await Customer.findAll({
      where,
      attributes: ["id", "pushToken"],
      raw: true,
    });

    const tokens = (customers as any[])
      .map((c) => c.pushToken)
      .filter((t): t is string => !!t && t.startsWith("ExponentPushToken"));

    console.log(
      `[announcement] broadcast: ${customers.length} customer(s) matched, ${tokens.length} with a valid push token`,
    );

    if (tokens.length === 0) return;

    for (let i = 0; i < tokens.length; i += CHUNK_SIZE) {
      const chunk = tokens.slice(i, i + CHUNK_SIZE);
      const messages = chunk.map((token) => ({
        to: token,
        sound: "default",
        title,
        body,
        data: { type: "announcement", announcementId },
      }));

      try {
        const res = await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(messages),
        });
        // NEW - Expo's push endpoint can return HTTP 200 while still
        // rejecting individual messages (e.g. "DeviceNotRegistered",
        // a malformed token). The original version never read this
        // body at all, so a per-message rejection was completely
        // invisible - the fetch "succeeded" from this code's point of
        // view even when nothing was actually delivered.
        const json: any = await res.json().catch(() => null);
        const errors = (json?.data ?? []).filter(
          (r: any) => r.status === "error",
        );
        if (errors.length > 0) {
          console.warn(
            `[announcement] push chunk ${i / CHUNK_SIZE + 1}: ${errors.length} message(s) rejected by Expo:`,
            JSON.stringify(errors),
          );
        }
      } catch (err: any) {
        // One failed chunk shouldn't stop the remaining chunks from
        // being attempted - log and move on to the next batch.
        console.warn(
          `[announcement] push chunk ${i / CHUNK_SIZE + 1} failed:`,
          err?.message ?? err,
        );
      }

      if (i + CHUNK_SIZE < tokens.length) {
        await sleep(CHUNK_DELAY_MS);
      }
    }
  }

  async list(creator: CreatorContext) {
    const where: any = { tenantId: creator.tenantId };
    if (creator.role !== "tenant_super_admin") {
      where[Op.or as any] = [
        { locationId: { [Op.in]: creator.locationIds } },
        { locationId: null },
      ];
    }
    return Announcement.findAll({ where, order: [["publishedAt", "DESC"]] });
  }

  async update(
    creator: CreatorContext,
    id: string,
    data: UpdateAnnouncementDTO,
  ) {
    const announcement = await this.findAccessible(creator, id);
    if (data.locationId !== undefined) {
      this.assertLocationAllowed(creator, data.locationId);
    }
    await announcement.update({
      locationId:
        data.locationId !== undefined
          ? data.locationId
          : announcement.locationId,
      title: data.title ?? announcement.title,
      body: data.body ?? announcement.body,
      type: data.type ?? announcement.type,
      imageUrl:
        data.imageUrl !== undefined ? data.imageUrl : announcement.imageUrl,
      isActive: data.isActive ?? announcement.isActive,
      publishedAt: data.publishedAt
        ? new Date(data.publishedAt)
        : announcement.publishedAt,
    });
    return announcement;
  }

  async remove(creator: CreatorContext, id: string) {
    const announcement = await this.findAccessible(creator, id);
    await announcement.destroy();
  }

  private async findAccessible(creator: CreatorContext, id: string) {
    const announcement = await Announcement.findOne({
      where: { id, tenantId: creator.tenantId },
    });
    if (!announcement) throw new NotFoundError("Announcement not found");
    if (creator.role !== "tenant_super_admin") {
      if (
        announcement.locationId &&
        !creator.locationIds.includes(announcement.locationId)
      ) {
        throw new ForbiddenError(
          "You can only manage announcements for your own branch",
        );
      }
    }
    return announcement;
  }

  async getActiveForCustomer(tenantId: string, locationId: string) {
    return Announcement.findAll({
      where: {
        tenantId,
        isActive: true,
        publishedAt: { [Op.lte]: new Date() },
        [Op.or]: [{ locationId }, { locationId: null }],
      },
      order: [["publishedAt", "DESC"]],
      limit: 20,
    });
  }
}

export default new AnnouncementService();

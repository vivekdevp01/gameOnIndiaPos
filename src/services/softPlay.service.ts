// // import { Op } from "sequelize";
// // import SoftPlaySession from "../db/models/softPlaySession";
// // import Card from "../db/models/card";
// // import Customer from "../db/models/customer";
// // import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";

// // interface CreatorContext {
// //   tenantId: string;
// //   userId: string;
// //   role: string;
// //   locationIds: string[];
// // }

// // // How long a session that's already run out of time still shows up
// // // in the "active" list, flagged as overdue, before it drops off
// // // entirely. Matches the requirement directly: staff should still see
// // // who's overdue, but only for a bounded window, not forever.
// // const OVERDUE_GRACE_MINUTES = 60;

// // class SoftPlayService {
// //   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
// //     if (
// //       creator.role !== "tenant_super_admin" &&
// //       !creator.locationIds.includes(locationId)
// //     ) {
// //       throw new ForbiddenError(
// //         "You can only view soft-play sessions for your own branch",
// //       );
// //     }
// //   }

// //   // The display screen's main data source. Deliberately does NOT
// //   // store or rely on a computed "status" - remaining time is worked
// //   // out fresh, right here, every single call, from just two stored
// //   // facts (checkedInAt, durationMinutes). This means there is no
// //   // background job that keeps this correct - nothing can go stale
// //   // because a cron didn't run, since nothing is ever pre-computed and
// //   // cached in the first place.
// //   async getActiveSessions(creator: CreatorContext, locationId?: string) {
// //     const where: any = { tenantId: creator.tenantId, status: "active" };

// //     if (creator.role === "tenant_super_admin") {
// //       if (locationId) where.locationId = locationId;
// //     } else {
// //       where.locationId = locationId
// //         ? locationId
// //         : { [Op.in]: creator.locationIds };
// //       if (locationId) this.assertLocationAllowed(creator, locationId);
// //     }

// //     const sessions = await SoftPlaySession.findAll({
// //       where,
// //       include: [{ model: Card, include: [{ model: Customer }] }],
// //       order: [["checkedInAt", "ASC"]],
// //     });

// //     const now = Date.now();
// //     const result = sessions
// //       .map((s) => {
// //         const elapsedSeconds = Math.floor(
// //           (now - new Date(s.checkedInAt).getTime()) / 1000,
// //         );
// //         const totalSeconds = s.durationMinutes * 60;
// //         const remainingSeconds = totalSeconds - elapsedSeconds;
// //         const customer = (s as any).Card?.Customer;
// //         return {
// //           id: s.id,
// //           cardId: s.cardId,
// //           customerName: customer?.name ?? "Unknown",
// //           checkedInAt: s.checkedInAt,
// //           durationMinutes: s.durationMinutes,
// //           remainingSeconds,
// //           isOverdue: remainingSeconds <= 0,
// //         };
// //       })
// //       // Drop anything that ran out of time more than the grace
// //       // window ago - this IS the "archive after 1 hour" behavior,
// //       // achieved by simply no longer surfacing it here. The row
// //       // itself is untouched in the database for history/reporting;
// //       // it just stops appearing on the live display.
// //       .filter((s) => s.remainingSeconds > -OVERDUE_GRACE_MINUTES * 60);

// //     return result;
// //   }

// //   // Staff-triggered early end (child leaves before their hour is up).
// //   // Idempotent in effect - checking out an already-checked-out
// //   // session just tells you plainly that it's already done, rather
// //   // than silently double-processing anything.
// //   async checkOut(creator: CreatorContext, sessionId: string) {
// //     const session = await SoftPlaySession.findOne({
// //       where: { id: sessionId, tenantId: creator.tenantId },
// //     });
// //     if (!session) throw new NotFoundError("Session not found");
// //     this.assertLocationAllowed(creator, session.locationId);

// //     if (session.status === "checked_out") {
// //       throw new ForbiddenError("This session is already checked out");
// //     }

// //     await session.update({
// //       status: "checked_out",
// //       checkedOutAt: new Date(),
// //       checkedOutBy: creator.userId,
// //     });

// //     return session;
// //   }
// // }

// // export default new SoftPlayService();

// import { Op } from "sequelize";
// import SoftPlaySession from "../db/models/softPlaySession";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // How long a session that's already run out of time still shows up
// // in the "active" list, flagged as overdue, before it drops off
// // entirely. Matches the requirement directly: staff should still see
// // who's overdue, but only for a bounded window, not forever.
// const OVERDUE_GRACE_MINUTES = 60;

// class SoftPlayService {
//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only view soft-play sessions for your own branch",
//       );
//     }
//   }

//   // The display screen's main data source. Deliberately does NOT
//   // store or rely on a computed "status" - remaining time is worked
//   // out fresh, right here, every single call, from just two stored
//   // facts (checkedInAt, durationMinutes). This means there is no
//   // background job that keeps this correct - nothing can go stale
//   // because a cron didn't run, since nothing is ever pre-computed and
//   // cached in the first place.
//   async getActiveSessions(creator: CreatorContext, locationId?: string) {
//     const where: any = { tenantId: creator.tenantId, status: "active" };

//     if (creator.role === "tenant_super_admin") {
//       if (locationId) where.locationId = locationId;
//     } else {
//       where.locationId = locationId
//         ? locationId
//         : { [Op.in]: creator.locationIds };
//       if (locationId) this.assertLocationAllowed(creator, locationId);
//     }

//     const sessions = await SoftPlaySession.findAll({
//       where,
//       include: [{ model: Card, include: [{ model: Customer }] }],
//       order: [["checkedInAt", "ASC"]],
//     });

//     const now = Date.now();
//     const result = sessions
//       .map((s) => {
//         const elapsedSeconds = Math.floor(
//           (now - new Date(s.checkedInAt).getTime()) / 1000,
//         );
//         const totalSeconds = s.durationMinutes * 60;
//         const remainingSeconds = totalSeconds - elapsedSeconds;
//         const cardRow = (s as any).Card;
//         const customer = cardRow?.Customer;
//         // FIXED (Phase C8) - a party/master/technician card has no
//         // linked Customer at all (cardId.customerId is null for every
//         // non-"customer" cardType), so this always showed "Unknown"
//         // for them - confirmed directly: every party card's soft-play
//         // session on this screen read as "Unknown" rather than saying
//         // whose party it actually was. Falls back to the card's own
//         // partyLabel (set at issuance, same short label shown
//         // elsewhere for this card) before giving up and saying
//         // "Game Card".
//         const displayName =
//           customer?.name ?? cardRow?.partyLabel ?? "Game Card";
//         return {
//           id: s.id,
//           cardId: s.cardId,
//           customerName: displayName,
//           checkedInAt: s.checkedInAt,
//           durationMinutes: s.durationMinutes,
//           remainingSeconds,
//           isOverdue: remainingSeconds <= 0,
//         };
//       })
//       // Drop anything that ran out of time more than the grace
//       // window ago - this IS the "archive after 1 hour" behavior,
//       // achieved by simply no longer surfacing it here. The row
//       // itself is untouched in the database for history/reporting;
//       // it just stops appearing on the live display.
//       .filter((s) => s.remainingSeconds > -OVERDUE_GRACE_MINUTES * 60);

//     return result;
//   }

//   // Staff-triggered early end (child leaves before their hour is up).
//   // Idempotent in effect - checking out an already-checked-out
//   // session just tells you plainly that it's already done, rather
//   // than silently double-processing anything.
//   async checkOut(creator: CreatorContext, sessionId: string) {
//     const session = await SoftPlaySession.findOne({
//       where: { id: sessionId, tenantId: creator.tenantId },
//     });
//     if (!session) throw new NotFoundError("Session not found");
//     this.assertLocationAllowed(creator, session.locationId);

//     if (session.status === "checked_out") {
//       throw new ForbiddenError("This session is already checked out");
//     }

//     await session.update({
//       status: "checked_out",
//       checkedOutAt: new Date(),
//       checkedOutBy: creator.userId,
//     });

//     return session;
//   }
// }

// export default new SoftPlayService();

// import { Op } from "sequelize";
// import SoftPlaySession from "../db/models/softPlaySession";
// import Card from "../db/models/card";
// import Customer from "../db/models/customer";
// import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";

// interface CreatorContext {
//   tenantId: string;
//   userId: string;
//   role: string;
//   locationIds: string[];
// }

// // How long a session that's already run out of time still shows up
// // in the "active" list, flagged as overdue, before it drops off
// // entirely. Matches the requirement directly: staff should still see
// // who's overdue, but only for a bounded window, not forever.
// const OVERDUE_GRACE_MINUTES = 60;

// class SoftPlayService {
//   private assertLocationAllowed(creator: CreatorContext, locationId: string) {
//     if (
//       creator.role !== "tenant_super_admin" &&
//       !creator.locationIds.includes(locationId)
//     ) {
//       throw new ForbiddenError(
//         "You can only view soft-play sessions for your own branch",
//       );
//     }
//   }

//   // The display screen's main data source. Deliberately does NOT
//   // store or rely on a computed "status" - remaining time is worked
//   // out fresh, right here, every single call, from just two stored
//   // facts (checkedInAt, durationMinutes). This means there is no
//   // background job that keeps this correct - nothing can go stale
//   // because a cron didn't run, since nothing is ever pre-computed and
//   // cached in the first place.
//   async getActiveSessions(creator: CreatorContext, locationId?: string) {
//     const where: any = { tenantId: creator.tenantId, status: "active" };

//     if (creator.role === "tenant_super_admin") {
//       if (locationId) where.locationId = locationId;
//     } else {
//       where.locationId = locationId
//         ? locationId
//         : { [Op.in]: creator.locationIds };
//       if (locationId) this.assertLocationAllowed(creator, locationId);
//     }

//     const sessions = await SoftPlaySession.findAll({
//       where,
//       include: [{ model: Card, include: [{ model: Customer }] }],
//       order: [["checkedInAt", "ASC"]],
//     });

//     const now = Date.now();
//     const result = sessions
//       .map((s) => {
//         const elapsedSeconds = Math.floor(
//           (now - new Date(s.checkedInAt).getTime()) / 1000,
//         );
//         const totalSeconds = s.durationMinutes * 60;
//         const remainingSeconds = totalSeconds - elapsedSeconds;
//         const customer = (s as any).Card?.Customer;
//         return {
//           id: s.id,
//           cardId: s.cardId,
//           customerName: customer?.name ?? "Unknown",
//           checkedInAt: s.checkedInAt,
//           durationMinutes: s.durationMinutes,
//           remainingSeconds,
//           isOverdue: remainingSeconds <= 0,
//         };
//       })
//       // Drop anything that ran out of time more than the grace
//       // window ago - this IS the "archive after 1 hour" behavior,
//       // achieved by simply no longer surfacing it here. The row
//       // itself is untouched in the database for history/reporting;
//       // it just stops appearing on the live display.
//       .filter((s) => s.remainingSeconds > -OVERDUE_GRACE_MINUTES * 60);

//     return result;
//   }

//   // Staff-triggered early end (child leaves before their hour is up).
//   // Idempotent in effect - checking out an already-checked-out
//   // session just tells you plainly that it's already done, rather
//   // than silently double-processing anything.
//   async checkOut(creator: CreatorContext, sessionId: string) {
//     const session = await SoftPlaySession.findOne({
//       where: { id: sessionId, tenantId: creator.tenantId },
//     });
//     if (!session) throw new NotFoundError("Session not found");
//     this.assertLocationAllowed(creator, session.locationId);

//     if (session.status === "checked_out") {
//       throw new ForbiddenError("This session is already checked out");
//     }

//     await session.update({
//       status: "checked_out",
//       checkedOutAt: new Date(),
//       checkedOutBy: creator.userId,
//     });

//     return session;
//   }
// }

// export default new SoftPlayService();

import { Op } from "sequelize";
import SoftPlaySession from "../db/models/softPlaySession";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import { NotFoundError, ForbiddenError } from "../utils/errors/app.error";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

// How long a session that's already run out of time still shows up
// in the "active" list, flagged as overdue, before it drops off
// entirely. Matches the requirement directly: staff should still see
// who's overdue, but only for a bounded window, not forever.
const OVERDUE_GRACE_MINUTES = 60;

class SoftPlayService {
  private assertLocationAllowed(creator: CreatorContext, locationId: string) {
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(locationId)
    ) {
      throw new ForbiddenError(
        "You can only view soft-play sessions for your own branch",
      );
    }
  }

  // The display screen's main data source. Deliberately does NOT
  // store or rely on a computed "status" - remaining time is worked
  // out fresh, right here, every single call, from just two stored
  // facts (checkedInAt, durationMinutes). This means there is no
  // background job that keeps this correct - nothing can go stale
  // because a cron didn't run, since nothing is ever pre-computed and
  // cached in the first place.
  async getActiveSessions(creator: CreatorContext, locationId?: string) {
    const where: any = { tenantId: creator.tenantId, status: "active" };

    if (creator.role === "tenant_super_admin") {
      if (locationId) where.locationId = locationId;
    } else {
      where.locationId = locationId
        ? locationId
        : { [Op.in]: creator.locationIds };
      if (locationId) this.assertLocationAllowed(creator, locationId);
    }

    const sessions = await SoftPlaySession.findAll({
      where,
      include: [{ model: Card, include: [{ model: Customer }] }],
      order: [["checkedInAt", "ASC"]],
    });

    const now = Date.now();
    const result = sessions
      .map((s) => {
        // NEW (pause/resume) - while paused, use pausedAt INSTEAD of
        // "now" as the clock that elapsed time is measured up to, so
        // the countdown genuinely freezes rather than just hiding the
        // ticking number on the display. pausedSeconds (every past
        // pause, summed) is subtracted either way, so resuming picks
        // up exactly where it left off instead of losing or gaining
        // time.
        const clockMs = s.pausedAt ? new Date(s.pausedAt).getTime() : now;
        const elapsedSeconds =
          Math.floor((clockMs - new Date(s.checkedInAt).getTime()) / 1000) -
          s.pausedSeconds;
        const totalSeconds = s.durationMinutes * 60;
        const remainingSeconds = totalSeconds - elapsedSeconds;
        const cardRow = (s as any).Card;
        const customer = cardRow?.Customer;
        // FIXED (Phase C8) - a party/master/technician card has no
        // linked Customer at all (cardId.customerId is null for every
        // non-"customer" cardType), so this always showed "Unknown"
        // for them - confirmed directly: every party card's soft-play
        // session on this screen read as "Unknown" rather than saying
        // whose party it actually was. Falls back to the card's own
        // partyLabel (set at issuance, same short label shown
        // elsewhere for this card) before giving up and saying
        // "Game Card".
        const displayName =
          customer?.name ?? cardRow?.partyLabel ?? "Game Card";
        return {
          id: s.id,
          cardId: s.cardId,
          customerName: displayName,
          checkedInAt: s.checkedInAt,
          durationMinutes: s.durationMinutes,
          remainingSeconds,
          isOverdue: remainingSeconds <= 0,
          isPaused: !!s.pausedAt,
        };
      })
      // Drop anything that ran out of time more than the grace
      // window ago - this IS the "archive after 1 hour" behavior,
      // achieved by simply no longer surfacing it here. The row
      // itself is untouched in the database for history/reporting;
      // it just stops appearing on the live display.
      .filter((s) => s.remainingSeconds > -OVERDUE_GRACE_MINUTES * 60);

    return result;
  }

  // Staff-triggered early end (child leaves before their hour is up).
  // Idempotent in effect - checking out an already-checked-out
  // session just tells you plainly that it's already done, rather
  // than silently double-processing anything.
  async checkOut(creator: CreatorContext, sessionId: string) {
    const session = await SoftPlaySession.findOne({
      where: { id: sessionId, tenantId: creator.tenantId },
    });
    if (!session) throw new NotFoundError("Session not found");
    this.assertLocationAllowed(creator, session.locationId);

    if (session.status === "checked_out") {
      throw new ForbiddenError("This session is already checked out");
    }

    await session.update({
      status: "checked_out",
      checkedOutAt: new Date(),
      checkedOutBy: creator.userId,
    });

    return session;
  }

  // NEW (pause/resume) - freezes THIS ONE child's countdown (e.g. a
  // washroom/snack break) without checking them out and without it
  // costing them play time. No-ops (doesn't double-set pausedAt) if
  // already paused, so a doubled click/tap can't corrupt the pause
  // math below.
  async pause(creator: CreatorContext, sessionId: string) {
    const session = await SoftPlaySession.findOne({
      where: { id: sessionId, tenantId: creator.tenantId },
    });
    if (!session) throw new NotFoundError("Session not found");
    this.assertLocationAllowed(creator, session.locationId);
    if (session.status === "checked_out") {
      throw new ForbiddenError("This session is already checked out");
    }
    if (!session.pausedAt) {
      await session.update({ pausedAt: new Date() });
    }
    return session;
  }

  // Adds the just-finished pause's duration onto the running total
  // (pausedSeconds) and clears pausedAt - see getActiveSessions above
  // for exactly how that combination keeps the countdown accurate.
  async resume(creator: CreatorContext, sessionId: string) {
    const session = await SoftPlaySession.findOne({
      where: { id: sessionId, tenantId: creator.tenantId },
    });
    if (!session) throw new NotFoundError("Session not found");
    this.assertLocationAllowed(creator, session.locationId);
    if (session.status === "checked_out") {
      throw new ForbiddenError("This session is already checked out");
    }
    if (session.pausedAt) {
      const pausedForSeconds = Math.floor(
        (Date.now() - new Date(session.pausedAt).getTime()) / 1000,
      );
      await session.update({
        pausedAt: null,
        pausedSeconds: session.pausedSeconds + pausedForSeconds,
      });
    }
    return session;
  }
}

export default new SoftPlayService();

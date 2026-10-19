// NEW FILE (replaces the earlier version) - src/services/gamePlayDetail.service.ts
//
// Drill-down behind the Game Report: click "Bowling = 29 plays" and see
// every tap on that one game - who, which card, what time, how much was
// cut - together with the tickets / gifts the machine paid out, all on
// ONE time-ordered list.
//
// READ-ONLY. It writes nothing, changes no table, and does not touch
// getGameReport() or any reader-gateway code. Numbers use the same
// filters as getGameReport() (type "deduct", cardType "customer"), so
// "totalPlays" and "uniqueCards" here always equal the report row.
import { Op } from "sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import DeviceTicketEvent from "../db/models/deviceTicketEvent";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Device from "../db/models/device";
import User from "../db/models/user";
import { istStart, istEnd, istTodayISO } from "../utils/date.util";
import { ForbiddenError, NotFoundError } from "../utils/errors/app.error";
import {
  buildTimeline,
  summarise,
  CardInfo,
  RawPlay,
  RawWin,
} from "./gamePlayTimeline.util";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface GamePlaysFilters {
  startDate?: string; // YYYY-MM-DD (IST). Default: today
  endDate?: string; // YYYY-MM-DD (IST). Default: today
  page?: number;
  pageSize?: number;
  // Also list plays made with staff cards (master / technician / party /
  // soft-play-exit). They cost nothing, so they are NOT part of the
  // Game Report's "Total Plays" - hidden unless asked for.
  includeStaffCards?: boolean;
}

const STAFF_CARD_TYPES = ["master", "technician", "soft_play_exit", "party"];
// Safety cap - one game, one range. Far above a normal day.
const MAX_PLAYS = 5000;

class GamePlayDetailService {
  async getGamePlays(
    creator: CreatorContext,
    deviceId: string,
    filters: GamePlaysFilters = {},
  ) {
    // Tenant-scoped lookup - another tenant's id is simply "not found".
    const device = await Device.findOne({
      where: { id: deviceId, tenantId: creator.tenantId },
      attributes: ["id", "deviceId", "name", "machineNo", "locationId"],
    });
    if (!device) throw new NotFoundError("Device not found");

    // A branch user can only look at their own branch's machines.
    if (
      creator.role !== "tenant_super_admin" &&
      !creator.locationIds.includes(device.locationId)
    ) {
      throw new ForbiddenError("You can only view plays for your own branch");
    }

    const startDate = filters.startDate || istTodayISO();
    const endDate = filters.endDate || startDate;
    const range = { [Op.between]: [istStart(startDate), istEnd(endDate)] };
    const includeStaff = !!filters.includeStaffCards;

    const playWhere: any = {
      tenantId: creator.tenantId,
      type: "deduct",
      deviceId: device.id,
      createdAt: range,
      cardType: includeStaff
        ? { [Op.in]: ["customer", ...STAFF_CARD_TYPES] }
        : "customer",
    };

    const [playRows, staffCardPlays, winRows, creditRows] = await Promise.all([
      WalletTransaction.findAll({
        where: playWhere,
        order: [["createdAt", "DESC"]],
        limit: MAX_PLAYS,
      }),
      // always counted, so the summary can say "N free plays" even
      // while the list itself is hiding them
      WalletTransaction.count({
        where: {
          tenantId: creator.tenantId,
          type: "deduct",
          deviceId: device.id,
          createdAt: range,
          cardType: { [Op.in]: STAFF_CARD_TYPES },
        },
      }),
      DeviceTicketEvent.findAll({
        where: {
          tenantId: creator.tenantId,
          deviceId: device.id,
          createdAt: range,
        },
        order: [["createdAt", "DESC"]],
        limit: MAX_PLAYS,
      }),
      // An e-ticket win is also written to the card's wallet as a
      // "ticket_credit" row - that row is what tells us WHOSE card it was.
      WalletTransaction.findAll({
        where: {
          tenantId: creator.tenantId,
          type: "ticket_credit",
          deviceId: device.id,
          createdAt: range,
        },
        limit: MAX_PLAYS,
      }),
    ]);

    // Wallet rows are keyed exactly the way readerGateway.winTickets()
    // writes them: `${reader deviceId}-${requestId}-win_tickets`.
    const creditByRef = new Map<string, WalletTransaction>();
    for (const c of creditRows) {
      if (c.referenceId) creditByRef.set(c.referenceId, c);
    }

    // ── cards, customers, staff names ──
    const cardIds = new Set<string>();
    playRows.forEach((p) => cardIds.add(p.cardId));
    creditRows.forEach((c) => cardIds.add(c.cardId));
    const cards = cardIds.size
      ? await Card.findAll({
          where: { id: { [Op.in]: [...cardIds] }, tenantId: creator.tenantId },
          attributes: ["id", "rfidUid", "customerId"],
          paranoid: false, // a since-replaced card must still show
        })
      : [];
    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({
          where: { id: { [Op.in]: customerIds }, tenantId: creator.tenantId },
          attributes: ["id", "name", "phone", "isVip"],
          paranoid: false,
        })
      : [];
    const customerById = new Map(customers.map((c) => [c.id, c]));

    const cardInfo = new Map<string, CardInfo>();
    for (const c of cards) {
      const cu = c.customerId ? customerById.get(c.customerId) : undefined;
      cardInfo.set(c.id, {
        cardNumber: c.rfidUid ?? null,
        customerId: cu?.id ?? null,
        customerName: cu?.name ?? null,
        customerPhone: cu?.phone ?? null,
        isVip: !!cu?.isVip,
      });
    }

    const reverserIds = [
      ...new Set(playRows.map((p) => p.reversedBy).filter(Boolean)),
    ] as string[];
    const reversers = reverserIds.length
      ? await User.findAll({
          where: { id: { [Op.in]: reverserIds } },
          attributes: ["id", "name"],
        })
      : [];
    const reverserName = new Map(reversers.map((u) => [u.id, u.name]));

    // ── plain rows for the pure builder ──
    const plays: RawPlay[] = playRows.map((t) => ({
      id: t.id,
      at: t.createdAt,
      cardId: t.cardId,
      cardType: t.cardType ?? "customer",
      amount: Number(parseFloat(t.finalAmount || "0").toFixed(2)),
      mainUsed: Number(Math.abs(parseFloat(t.amountMain || "0")).toFixed(2)),
      bonusUsed: Number(Math.abs(parseFloat(t.amountBonus || "0")).toFixed(2)),
      balanceAfter: Number(
        (
          parseFloat(t.balanceAfterMain || "0") +
          parseFloat(t.balanceAfterBonus || "0")
        ).toFixed(2),
      ),
      isReversed: !!t.isReversed,
      reversedAt: t.reversedAt ?? null,
      reversedByName: t.reversedBy
        ? (reverserName.get(t.reversedBy) ?? null)
        : null,
      referenceId: t.referenceId ?? null,
    }));

    const wins: RawWin[] = winRows.map((e) => {
      const credit =
        e.ticketType === 0
          ? creditByRef.get(`${device.deviceId}-${e.requestId}-win_tickets`)
          : undefined;
      return {
        id: e.id,
        at: e.createdAt,
        ticketType: (e.ticketType ?? 1) as 0 | 1 | 2,
        count: e.ticketsWon ?? 0,
        cardId: credit?.cardId ?? null,
        ticketBalanceAfter: credit?.balanceAfterTickets ?? null,
      };
    });

    const { timeline } = buildTimeline(plays, wins, cardInfo);
    const summary = summarise(plays, wins, staffCardPlays);

    // ── paging over the merged list (newest first) ──
    const page =
      filters.page && filters.page > 0 ? Math.floor(filters.page) : 1;
    const pageSize =
      filters.pageSize && filters.pageSize > 0
        ? Math.min(Math.floor(filters.pageSize), 500)
        : 100;
    const total = timeline.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return {
      serverTime: new Date(),
      device: {
        id: device.id,
        name: device.name,
        machineNo: device.machineNo ?? null,
      },
      range: { startDate, endDate },
      summary,
      truncated: playRows.length >= MAX_PLAYS,
      timeline: timeline.slice((page - 1) * pageSize, page * pageSize),
      pagination: { total, page, pageSize, totalPages },
    };
  }
}

export default new GamePlayDetailService();

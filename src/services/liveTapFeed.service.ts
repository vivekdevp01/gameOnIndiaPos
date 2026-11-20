// NEW FILE - src/services/liveTapFeed.service.ts
//
// LIVE TAP FEED - one real-time list of the latest taps on EVERY game of
// a branch (who tapped, which game, what time to the second, how much was
// cut, balance left, how many times that card has played, and every
// e-ticket / physical ticket / gift the machines paid out), newest first.
//
// It is the "all games at once" version of the Game Report drill-down
// (gamePlayDetail.service.ts), which still works exactly as before.
//
// READ-ONLY. It writes nothing, changes no table and does not touch
// getGameReport(), getGamePlays() or any reader-gateway code. It uses the
// same rows and the same filters (type "deduct", cardType "customer"), so
// the customer numbers always agree with the Game Report. Party-card taps
// (Rs 0) are shown too, clearly marked PARTY; master / technician /
// soft-play-exit cards stay hidden unless asked for.
//
// Built for a screen that refreshes every 2 seconds:
//   - first call  -> the latest N entries (+ today's summary and per-game strip)
//   - next calls  -> pass `since` (the cursor from the last answer) and only
//                    the NEW entries come back, so each refresh is tiny
//   - `before`    -> "load older" paging
//   - the summary is cached for 2 seconds on the server, so ten screens
//     refreshing together still cost one set of totals
import { Op, QueryTypes } from "sequelize";
import sequelize from "../db/models/sequelize";
import WalletTransaction from "../db/models/walletTransaction";
import DeviceTicketEvent from "../db/models/deviceTicketEvent";
import Card from "../db/models/card";
import Customer from "../db/models/customer";
import Party from "../db/models/party";
import PartyCardAssignment from "../db/models/partyCardAssignment";
import CardGameEntitlement from "../db/models/cardEntitlement";
import Device from "../db/models/device";
import Location from "../db/models/location";
import User from "../db/models/user";
import { istStart, istEnd, istTodayISO } from "../utils/date.util";
import { BadRequestError, ForbiddenError, NotFoundError } from "../utils/errors/app.error";
import {
  buildLiveFeed,
  FeedCard,
  FeedDevice,
  FeedHistory,
  FeedLinkPlay,
  FeedParty,
  FeedPlay,
  FeedWin,
  WIN_LINK_WINDOW_MS,
} from "./liveTapFeed.util";

interface CreatorContext {
  tenantId: string;
  userId: string;
  role: string;
  locationIds: string[];
}

export interface LiveTapFilters {
  startDate?: string; // YYYY-MM-DD (IST). Default: today
  endDate?: string; // YYYY-MM-DD (IST). Default: startDate
  locationId?: string; // one branch (super admin can leave it out = all branches)
  deviceId?: string; // only one game
  q?: string; // name / phone / card number
  includeStaffCards?: boolean;
  view?: "all" | "customers" | "party"; // which cards: default all (customers + party)
  limit?: number; // default 100, max 300
  since?: Date; // cursor from the previous answer -> only newer entries
  before?: Date; // "load older": entries older than this
}

// Cards that are NOT a customer's and NOT a party's (hidden unless asked for).
const STAFF_CARD_TYPES = ["master", "technician", "soft_play_exit"];
function cardTypesFor(view: string | undefined, includeStaff: boolean) {
  if (view === "customers") return ["customer"];
  if (view === "party") return ["party"];
  return includeStaff
    ? ["customer", "party", ...STAFF_CARD_TYPES]
    : ["customer", "party"];
}
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 300;
// A refresh that finds more than this many new rows tells the screen to
// reload from scratch instead (tab was asleep for a long time).
const INCREMENTAL_MAX = 200;
// A row can become visible a moment after a newer one (it is written by a
// different request), so a refresh re-reads the last few seconds and the
// screen drops the duplicates by id.
const OVERLAP_MS = 5000;
const SEARCH_WIN_SCAN = 1000;

// ── tiny in-memory caches (per server process, tenant-scoped keys) ──
const SUMMARY_TTL_MS = 2000;
const DEVICE_TTL_MS = 20000;
const LOCATION_TTL_MS = 60000;
const SEARCH_TTL_MS = 20000;
const CACHE_MAX = 300;

interface Timed<T> {
  at: number;
  value: T;
}
function fromCache<T>(m: Map<string, Timed<T>>, key: string, ttl: number) {
  const hit = m.get(key);
  return hit && Date.now() - hit.at < ttl ? hit.value : undefined;
}
function toCache<T>(m: Map<string, Timed<T>>, key: string, value: T) {
  if (m.size >= CACHE_MAX) m.clear();
  m.set(key, { at: Date.now(), value });
}

interface PartyAssign {
  at: number;
  partyId: string | null;
  label: string | null;
}

interface DeviceRow extends FeedDevice {
  id: string;
  locationId: string;
  deviceType: string;
  status: string;
  readerId: string | null; // the reader's own deviceId, used in wallet reference ids
}

const summaryCache = new Map<string, Timed<any>>();
const deviceCache = new Map<string, Timed<DeviceRow[]>>();
const locationCache = new Map<string, Timed<Map<string, string>>>();
const searchCache = new Map<string, Timed<string[]>>();

const money = (v: string | number | null | undefined) =>
  Number(parseFloat(String(v ?? "0")).toFixed(2));
const toDate = (v: unknown): Date | null => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v as string);
  return Number.isNaN(d.getTime()) ? null : d;
};

class LiveTapFeedService {
  async getLiveTaps(creator: CreatorContext, filters: LiveTapFilters = {}) {
    const tenantId = creator.tenantId;

    // ── who can see which branch ──
    let locIds: string[] | null; // null = every branch of the tenant
    if (creator.role === "tenant_super_admin") {
      locIds = filters.locationId ? [filters.locationId] : null;
    } else {
      const allowed = creator.locationIds ?? [];
      if (filters.locationId) {
        if (!allowed.includes(filters.locationId)) {
          throw new ForbiddenError(
            "You can only view the live taps of your own branch",
          );
        }
        locIds = [filters.locationId];
      } else {
        locIds = allowed;
      }
    }

    // ── date range ──
    const startDate = filters.startDate || istTodayISO();
    const endDate = filters.endDate || startDate;
    if (endDate < startDate) {
      throw new BadRequestError("endDate cannot be before startDate");
    }
    const rangeStart = istStart(startDate);
    const rangeEnd = istEnd(endDate);
    const isLive = endDate >= istTodayISO() && startDate <= istTodayISO();

    const limit = Math.min(
      Math.max(Math.floor(filters.limit ?? DEFAULT_LIMIT), 1),
      MAX_LIMIT,
    );
    const includeStaff = !!filters.includeStaffCards;
    const cardTypes = cardTypesFor(filters.view, includeStaff);
    const mode: "full" | "incremental" | "older" = filters.since
      ? "incremental"
      : filters.before
        ? "older"
        : "full";

    const empty = (extra: Record<string, unknown> = {}) => ({
      serverTime: new Date(),
      range: { startDate, endDate },
      isLive,
      mode,
      reset: false,
      hasMore: false,
      cursor: (filters.since ?? rangeStart).toISOString(),
      oldestAt: null as string | null,
      entries: [],
      summary: this.blankSummary(),
      games: [],
      ...extra,
    });

    if (locIds && locIds.length === 0) return empty();

    // ── optional single game ──
    const allDevices = await this.getDevices(tenantId);
    const deviceMap = new Map(allDevices.map((d) => [d.id, d]));
    let onlyDevice: DeviceRow | undefined;
    if (filters.deviceId) {
      onlyDevice = deviceMap.get(filters.deviceId);
      if (!onlyDevice) throw new NotFoundError("Game not found");
      if (locIds && !locIds.includes(onlyDevice.locationId)) {
        throw new ForbiddenError("You can only view games of your own branch");
      }
    }

    const locationNames = await this.getLocationNames(tenantId);

    // today's totals + the per-game strip (cached for 2 s)
    const summaryPromise = this.getSummary(
      tenantId,
      locIds,
      onlyDevice ? onlyDevice.id : null,
      startDate,
      endDate,
      rangeStart,
      rangeEnd,
      allDevices,
    );

    // ── search: name / phone / card number -> the cards it matches ──
    const term = (filters.q ?? "").trim();
    let searchCardIds: string[] | null = null;
    if (term.length >= 2) {
      searchCardIds = await this.resolveSearch(tenantId, term);
      if (searchCardIds.length === 0) {
        const s = await summaryPromise;
        return empty({ summary: s.summary, games: s.games });
      }
    }

    // ── the time window ──
    const from =
      mode === "incremental"
        ? new Date(
            Math.max(
              rangeStart.getTime(),
              (filters.since as Date).getTime() - OVERLAP_MS,
            ),
          )
        : rangeStart;
    const createdAt: Record<symbol, Date> = { [Op.gte]: from };
    if (filters.before && filters.before < rangeEnd) {
      createdAt[Op.lt] = filters.before;
    } else {
      createdAt[Op.lte] = rangeEnd;
    }

    const fetchLimit =
      mode === "incremental" ? INCREMENTAL_MAX + 1 : limit + 1;

    const playWhere: any = {
      tenantId,
      type: "deduct",
      deviceId: onlyDevice ? onlyDevice.id : { [Op.ne]: null },
      createdAt,
      cardType: { [Op.in]: cardTypes },
    };
    if (locIds) playWhere.locationId = { [Op.in]: locIds };
    if (searchCardIds) playWhere.cardId = { [Op.in]: searchCardIds };

    const winWhere: any = { tenantId, createdAt };
    if (locIds) winWhere.locationId = { [Op.in]: locIds };
    if (onlyDevice) winWhere.deviceId = onlyDevice.id;

    const [playRows0, winRows0] = await Promise.all([
      WalletTransaction.findAll({
        where: playWhere,
        order: [["createdAt", "DESC"]],
        limit: fetchLimit,
      }),
      DeviceTicketEvent.findAll({
        where: winWhere,
        order: [["createdAt", "DESC"]],
        limit: searchCardIds ? SEARCH_WIN_SCAN : fetchLimit,
      }),
    ]);

    // Screen was asleep for a long while: tell it to reload from scratch.
    if (
      mode === "incremental" &&
      (playRows0.length > INCREMENTAL_MAX || winRows0.length > INCREMENTAL_MAX)
    ) {
      const s = await summaryPromise;
      return empty({ reset: true, summary: s.summary, games: s.games });
    }

    // An e-ticket win is also written to the card's wallet as a
    // "ticket_credit" row - that row tells us WHOSE card it was. It is
    // keyed exactly the way readerGateway.winTickets() writes it.
    const creditFor = async (wins: DeviceTicketEvent[]) => {
      const refs: string[] = [];
      const refOf = new Map<string, string>(); // win id -> referenceId
      for (const w of wins) {
        if (w.ticketType !== 0) continue;
        const dev = deviceMap.get(w.deviceId);
        if (!dev || !dev.readerId) continue;
        const ref = `${dev.readerId}-${w.requestId}-win_tickets`;
        refs.push(ref);
        refOf.set(w.id, ref);
      }
      const byRef = new Map<string, WalletTransaction>();
      if (refs.length) {
        const credits = await WalletTransaction.findAll({
          where: {
            tenantId,
            type: "ticket_credit",
            referenceId: { [Op.in]: refs },
          },
        });
        for (const c of credits) byRef.set(c.referenceId, c);
      }
      return { byRef, refOf };
    };

    let winRows = winRows0;
    let credit = await (searchCardIds ? creditFor(winRows) : null);
    if (searchCardIds && credit) {
      // searching: keep only e-ticket wins credited to the matching cards
      const ids = new Set(searchCardIds);
      const c = credit;
      winRows = winRows.filter((w) => {
        const ref = c.refOf.get(w.id);
        const cr = ref ? c.byRef.get(ref) : undefined;
        return !!cr && ids.has(cr.cardId);
      });
    }

    // ── merge plays + wins, newest first, keep one page ──
    const merged = [
      ...playRows0.map((r) => ({ at: r.createdAt.getTime(), play: r })),
      ...winRows.map((r) => ({ at: r.createdAt.getTime(), win: r })),
    ].sort((a, b) => b.at - a.at);
    let hasMore = false;
    let kept = merged;
    if (mode !== "incremental") {
      hasMore = merged.length > limit;
      kept = merged.slice(0, limit);
    }
    const playRows = kept
      .map((m) => ("play" in m ? m.play : null))
      .filter((x): x is WalletTransaction => !!x);
    const winKept = kept
      .map((m) => ("win" in m ? m.win : null))
      .filter((x): x is DeviceTicketEvent => !!x);

    if (!credit) credit = await creditFor(winKept);

    // ── plays on the same games shortly before each physical / gift win ──
    const looseWins = winKept.filter((w) => w.ticketType !== 0);
    let linkRows: WalletTransaction[] = [];
    if (looseWins.length) {
      const devIds = [...new Set(looseWins.map((w) => w.deviceId))];
      const minAt = Math.min(...looseWins.map((w) => w.createdAt.getTime()));
      const maxAt = Math.max(...looseWins.map((w) => w.createdAt.getTime()));
      linkRows = await WalletTransaction.findAll({
        where: {
          tenantId,
          type: "deduct",
          deviceId: { [Op.in]: devIds },
          createdAt: {
            [Op.between]: [
              new Date(minAt - WIN_LINK_WINDOW_MS),
              new Date(maxAt),
            ],
          },
        },
        attributes: ["id", "cardId", "deviceId", "createdAt", "cardType"],
      });
    }

    // ── each card's own history -> "3rd play", "same card again in 12 s" ──
    const playCardIds = [...new Set(playRows.map((p) => p.cardId))];
    let historyRows: WalletTransaction[] = [];
    if (playCardIds.length) {
      const newestAt = Math.max(...playRows.map((p) => p.createdAt.getTime()));
      historyRows = await WalletTransaction.findAll({
        where: {
          tenantId,
          type: "deduct",
          cardId: { [Op.in]: playCardIds },
          deviceId: { [Op.ne]: null },
          createdAt: { [Op.between]: [rangeStart, new Date(newestAt)] },
          cardType: { [Op.in]: cardTypes },
        },
        attributes: [
          "id",
          "cardId",
          "deviceId",
          "createdAt",
          "finalAmount",
          "isReversed",
        ],
      });
    }

    // ── cards, customers, staff names ──
    const cardIds = new Set<string>(playCardIds);
    for (const c of credit.byRef.values()) cardIds.add(c.cardId);
    for (const l of linkRows) cardIds.add(l.cardId);
    const cards = cardIds.size
      ? await Card.findAll({
          where: { id: { [Op.in]: [...cardIds] }, tenantId },
          attributes: ["id", "rfidUid", "customerId", "cardType", "partyLabel", "partyId"],
          paranoid: false, // a since-replaced card must still show
        })
      : [];
    const customerIds = [
      ...new Set(cards.map((c) => c.customerId).filter(Boolean)),
    ] as string[];
    const customers = customerIds.length
      ? await Customer.findAll({
          where: { id: { [Op.in]: customerIds }, tenantId },
          attributes: ["id", "name", "phone", "isVip"],
          paranoid: false,
        })
      : [];
    const customerById = new Map(customers.map((c) => [c.id, c]));
    const cardInfo = new Map<string, FeedCard>();
    for (const c of cards) {
      const cu = c.customerId ? customerById.get(c.customerId) : undefined;
      cardInfo.set(c.id, {
        cardNumber: c.rfidUid ?? null,
        customerId: cu?.id ?? null,
        customerName: cu?.name ?? null,
        customerPhone: cu?.phone ?? null,
        isVip: !!cu?.isVip,
        cardType: c.cardType,
        partyLabel: c.partyLabel ?? null,
      });
    }

    // ── party cards: which party each tap belonged to (at that moment),
    //    and how many plays are used / allowed on that game ──
    const partyCardIds = cards.filter((c) => c.cardType === "party").map((c) => c.id);
    const partyAt = new Map<string, PartyAssign[]>();
    const partyById = new Map<string, Party>();
    const entitlementBy = new Map<string, { used: number; max: number | null }>();
    if (partyCardIds.length) {
      const [assigns, ents] = await Promise.all([
        PartyCardAssignment.findAll({
          where: { tenantId, cardId: { [Op.in]: partyCardIds } },
          attributes: ["cardId", "partyId", "partyLabel", "createdAt"],
          order: [["createdAt", "ASC"]],
        }),
        CardGameEntitlement.findAll({
          where: { tenantId, cardId: { [Op.in]: partyCardIds }, isActive: true },
          attributes: ["cardId", "deviceId", "maxPlays", "playsUsed"],
        }),
      ]);
      for (const a of assigns) {
        const list = partyAt.get(a.cardId) ?? [];
        list.push({
          at: a.createdAt.getTime(),
          partyId: a.partyId,
          label: a.partyLabel ?? null,
        });
        partyAt.set(a.cardId, list);
      }
      for (const c of cards) {
        if (c.cardType === "party" && c.partyId) {
          const list = partyAt.get(c.id) ?? [];
          if (!list.some((x) => x.partyId === c.partyId)) {
            list.push({ at: 0, partyId: c.partyId, label: c.partyLabel ?? null });
            partyAt.set(c.id, list);
          }
        }
      }
      const partyIds = [
        ...new Set(
          [...partyAt.values()].flat().map((x) => x.partyId).filter(Boolean),
        ),
      ] as string[];
      if (partyIds.length) {
        const parties = await Party.findAll({
          where: { id: { [Op.in]: partyIds }, tenantId },
          attributes: ["id", "label", "category", "cardCount"],
        });
        parties.forEach((x) => partyById.set(x.id, x));
      }
      for (const e of ents) {
        if (e.deviceId) {
          entitlementBy.set(`${e.cardId}|${e.deviceId}`, {
            used: e.playsUsed ?? 0,
            max: e.maxPlays ?? null,
          });
        }
      }
    }
    const partyOf = (cardId: string, at: Date): FeedParty | null => {
      const list = partyAt.get(cardId);
      if (!list || !list.length) return null;
      let pick = list[0];
      for (const x of list) if (x.at <= at.getTime()) pick = x;
      const pr = pick.partyId ? partyById.get(pick.partyId) : undefined;
      return {
        label: pr?.label ?? pick.label,
        category: pr?.category ?? null,
        cardCount: pr?.cardCount ?? null,
      };
    };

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
    const plays: FeedPlay[] = playRows.map((t) => ({
      id: t.id,
      at: t.createdAt,
      cardId: t.cardId,
      deviceId: t.deviceId as string,
      locationId: t.locationId,
      cardType: t.cardType ?? "customer",
      amount: money(t.finalAmount),
      mainUsed: Math.abs(money(t.amountMain)),
      bonusUsed: Math.abs(money(t.amountBonus)),
      balanceAfter: money(
        parseFloat(t.balanceAfterMain || "0") +
          parseFloat(t.balanceAfterBonus || "0"),
      ),
      isReversed: !!t.isReversed,
      reversedAt: t.reversedAt ?? null,
      reversedByName: t.reversedBy
        ? (reverserName.get(t.reversedBy) ?? null)
        : null,
      referenceId: t.referenceId ?? null,
      party: t.cardType === "party" ? partyOf(t.cardId, t.createdAt) : null,
      partyPlays:
        t.cardType === "party"
          ? (entitlementBy.get(`${t.cardId}|${t.deviceId}`) ?? null)
          : null,
    }));

    const history: FeedHistory[] = historyRows.map((h) => ({
      id: h.id,
      at: h.createdAt,
      cardId: h.cardId,
      deviceId: h.deviceId as string,
      amount: money(h.finalAmount),
      isReversed: !!h.isReversed,
    }));

    const wins: FeedWin[] = winKept.map((e) => {
      const ref = credit!.refOf.get(e.id);
      const cr = ref ? credit!.byRef.get(ref) : undefined;
      return {
        id: e.id,
        at: e.createdAt,
        deviceId: e.deviceId,
        locationId: e.locationId,
        ticketType: (e.ticketType ?? 1) as 0 | 1 | 2,
        count: e.ticketsWon ?? 0,
        cardId: cr?.cardId ?? null,
        ticketBalanceAfter: cr?.balanceAfterTickets ?? null,
      };
    });

    const linkPlays: FeedLinkPlay[] = linkRows.map((l) => ({
      id: l.id,
      at: l.createdAt,
      cardId: l.cardId,
      deviceId: l.deviceId as string,
      cardType: l.cardType ?? "customer",
    }));

    const devices = new Map<string, FeedDevice>(
      allDevices.map((d) => [d.id, { name: d.name, machineNo: d.machineNo }]),
    );

    const { entries } = buildLiveFeed({
      plays,
      history,
      wins,
      linkPlays,
      cards: cardInfo,
      devices,
      locations: locationNames,
    });

    const s = await summaryPromise;
    const newest = entries.length ? entries[0].at : null;
    const oldest = entries.length ? entries[entries.length - 1].at : null;
    return {
      serverTime: new Date(),
      range: { startDate, endDate },
      isLive,
      mode,
      reset: false,
      hasMore,
      cursor: (newest ?? filters.since ?? rangeStart).toISOString(),
      oldestAt: oldest ? oldest.toISOString() : null,
      entries,
      summary: s.summary,
      games: s.games,
    };
  }

  // ────────────────────────── helpers ──────────────────────────

  private blankSummary() {
    return {
      plays: 0,
      uniqueCards: 0,
      revenue: 0,
      reversedPlays: 0,
      staffCardPlays: 0,
      partyPlays: 0,
      eTickets: 0,
      physicalTickets: 0,
      gifts: 0,
      lastTapAt: null as string | null,
      activeGames: 0,
    };
  }

  private async getDevices(tenantId: string): Promise<DeviceRow[]> {
    const hit = fromCache(deviceCache, tenantId, DEVICE_TTL_MS);
    if (hit) return hit;
    const rows = await Device.findAll({
      where: { tenantId },
      attributes: [
        "id",
        "deviceId",
        "name",
        "machineNo",
        "locationId",
        "deviceType",
        "status",
      ],
    });
    const list: DeviceRow[] = rows.map((d) => ({
      id: d.id,
      name: d.name,
      machineNo: d.machineNo ?? null,
      locationId: d.locationId,
      deviceType: d.deviceType ?? "game",
      status: d.status ?? "active",
      readerId: d.deviceId ?? null,
    }));
    toCache(deviceCache, tenantId, list);
    return list;
  }

  private async getLocationNames(tenantId: string) {
    const hit = fromCache(locationCache, tenantId, LOCATION_TTL_MS);
    if (hit) return hit;
    const rows = await Location.findAll({
      where: { tenantId },
      attributes: ["id", "name"],
    });
    const m = new Map(rows.map((l) => [l.id, l.name]));
    toCache(locationCache, tenantId, m);
    return m;
  }

  // name / phone / card number -> ids of the cards it matches
  private async resolveSearch(tenantId: string, term: string) {
    const key = `${tenantId}|${term.toLowerCase()}`;
    const hit = fromCache(searchCache, key, SEARCH_TTL_MS);
    if (hit) return hit;
    const like = `%${term.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    const [byCard, byCustomer, byParty, byParties] = await Promise.all([
      Card.findAll({
        where: { tenantId, rfidUid: { [Op.like]: like } },
        attributes: ["id"],
        paranoid: false,
        limit: 300,
      }),
      Customer.findAll({
        where: {
          tenantId,
          [Op.or]: [
            { name: { [Op.like]: like } },
            { phone: { [Op.like]: like } },
          ],
        },
        attributes: ["id"],
        paranoid: false,
        limit: 300,
      }),
      // party name typed in the search box -> every card issued for it
      PartyCardAssignment.findAll({
        where: { tenantId, partyLabel: { [Op.like]: like } },
        attributes: ["cardId"],
        limit: 600,
      }),
      Party.findAll({
        where: { tenantId, label: { [Op.like]: like } },
        attributes: ["id"],
        limit: 100,
      }),
    ]);
    const ids = new Set(byCard.map((c) => c.id));
    byParty.forEach((a) => ids.add(a.cardId));
    if (byParties.length) {
      const asg = await PartyCardAssignment.findAll({
        where: { tenantId, partyId: { [Op.in]: byParties.map((x) => x.id) } },
        attributes: ["cardId"],
        limit: 1000,
      });
      asg.forEach((a) => ids.add(a.cardId));
    }
    if (byCustomer.length) {
      const cards = await Card.findAll({
        where: {
          tenantId,
          customerId: { [Op.in]: byCustomer.map((c) => c.id) },
        },
        attributes: ["id"],
        paranoid: false,
        limit: 600,
      });
      cards.forEach((c) => ids.add(c.id));
    }
    const list = [...ids];
    toCache(searchCache, key, list);
    return list;
  }

  // Totals for the scope (branch / game / dates) + one row per game.
  private async getSummary(
    tenantId: string,
    locIds: string[] | null,
    deviceId: string | null,
    startDate: string,
    endDate: string,
    rangeStart: Date,
    rangeEnd: Date,
    allDevices: DeviceRow[],
  ) {
    const key = `${tenantId}|${locIds ? locIds.join(",") : "*"}|${deviceId ?? "*"}|${startDate}|${endDate}`;
    const hit = fromCache(summaryCache, key, SUMMARY_TTL_MS);
    if (hit) return hit as { summary: ReturnType<LiveTapFeedService["blankSummary"]>; games: any[] };

    const replacements: Record<string, unknown> = {
      tenantId,
      from: rangeStart,
      to: rangeEnd,
    };
    let scope = "";
    if (locIds) {
      scope += " AND location_id IN (:locIds)";
      replacements.locIds = locIds;
    }
    if (deviceId) {
      scope += " AND device_id = :deviceId";
      replacements.deviceId = deviceId;
    }

    const [overall, perGame, tickets] = await Promise.all([
      sequelize.query(
        `SELECT
           COALESCE(SUM(card_type = 'customer'), 0)                                        AS plays,
           COALESCE(SUM(CASE WHEN card_type = 'customer' THEN final_amount END), 0)         AS revenue,
           COUNT(DISTINCT CASE WHEN card_type = 'customer' THEN card_id END)                AS uniqueCards,
           COALESCE(SUM(card_type = 'customer' AND is_reversed = 1), 0)                     AS reversedPlays,
           COALESCE(SUM(card_type NOT IN ('customer','party')), 0)                          AS staffCardPlays,
           COALESCE(SUM(card_type = 'party'), 0)                                            AS partyPlays,
           MAX(created_at)                                                                  AS lastTapAt
         FROM wallet_transactions
         WHERE tenant_id = :tenantId AND type = 'deduct' AND device_id IS NOT NULL
           AND created_at BETWEEN :from AND :to${scope}`,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(
        `SELECT
           device_id                                                                        AS deviceId,
           COALESCE(SUM(card_type = 'customer'), 0)                                        AS plays,
           COALESCE(SUM(CASE WHEN card_type = 'customer' THEN final_amount END), 0)         AS revenue,
           COUNT(DISTINCT CASE WHEN card_type = 'customer' THEN card_id END)                AS uniqueCards,
           COALESCE(SUM(card_type = 'party'), 0)                                            AS partyPlays,
           MAX(CASE WHEN card_type IN ('customer','party') THEN created_at END)            AS lastTapAt
         FROM wallet_transactions
         WHERE tenant_id = :tenantId AND type = 'deduct' AND device_id IS NOT NULL
           AND created_at BETWEEN :from AND :to${scope}
         GROUP BY device_id`,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(
        `SELECT ticket_type AS ticketType, COALESCE(SUM(tickets_won), 0) AS total
           FROM device_ticket_events
          WHERE tenant_id = :tenantId AND created_at BETWEEN :from AND :to${scope}
          GROUP BY ticket_type`,
        { replacements, type: QueryTypes.SELECT },
      ),
    ]);

    const o: any = (overall as any[])[0] ?? {};
    const ticketBy = new Map<number, number>();
    for (const t of tickets as any[]) {
      ticketBy.set(Number(t.ticketType), Number(t.total));
    }
    const stat = new Map<string, any>();
    for (const g of perGame as any[]) stat.set(g.deviceId, g);

    // every active game of the scope is listed (even with 0 plays), so a
    // silent machine is visible; a game with plays is listed regardless.
    const games = allDevices
      .filter((d) => {
        if (deviceId) return d.id === deviceId;
        if (locIds && !locIds.includes(d.locationId)) return false;
        return stat.has(d.id) || (d.deviceType === "game" && d.status === "active");
      })
      .map((d) => {
        const g = stat.get(d.id);
        return {
          deviceId: d.id,
          name: d.name,
          machineNo: d.machineNo,
          locationId: d.locationId,
          plays: g ? Number(g.plays) : 0,
          uniqueCards: g ? Number(g.uniqueCards) : 0,
          partyPlays: g ? Number(g.partyPlays) : 0,
          revenue: g ? money(g.revenue) : 0,
          lastTapAt: g ? (toDate(g.lastTapAt)?.toISOString() ?? null) : null,
        };
      })
      .sort((a, b) => {
        if (a.lastTapAt && b.lastTapAt) return a.lastTapAt < b.lastTapAt ? 1 : -1;
        if (a.lastTapAt) return -1;
        if (b.lastTapAt) return 1;
        return a.name.localeCompare(b.name);
      });

    const value = {
      summary: {
        plays: Number(o.plays ?? 0),
        uniqueCards: Number(o.uniqueCards ?? 0),
        revenue: money(o.revenue),
        reversedPlays: Number(o.reversedPlays ?? 0),
        staffCardPlays: Number(o.staffCardPlays ?? 0),
        partyPlays: Number(o.partyPlays ?? 0),
        eTickets: ticketBy.get(0) ?? 0,
        physicalTickets: ticketBy.get(1) ?? 0,
        gifts: ticketBy.get(2) ?? 0,
        lastTapAt: toDate(o.lastTapAt)?.toISOString() ?? null,
        activeGames: games.filter((g) => g.plays > 0 || g.partyPlays > 0).length,
      },
      games,
    };
    toCache(summaryCache, key, value);
    return value;
  }
}

export default new LiveTapFeedService();
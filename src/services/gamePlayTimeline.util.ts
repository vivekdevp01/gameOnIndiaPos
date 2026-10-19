// NEW FILE - src/services/gamePlayTimeline.util.ts
//
// Pure logic (no database) behind the Game Report drill-down: it takes
// the raw rows for ONE game and turns them into one time-ordered
// timeline. Kept separate from the service so it can be tested by
// itself with plain sample data.

export type StaffCardType =
  | "master"
  | "technician"
  | "soft_play_exit"
  | "party";

export interface RawPlay {
  id: string;
  at: Date;
  cardId: string;
  cardType: string; // "customer" | StaffCardType
  amount: number; // finalAmount
  mainUsed: number;
  bonusUsed: number;
  balanceAfter: number;
  isReversed: boolean;
  reversedAt: Date | null;
  reversedByName: string | null;
  referenceId: string | null;
}

export interface RawWin {
  id: string;
  at: Date;
  ticketType: 0 | 1 | 2; // 0 e-ticket, 1 physical, 2 gift
  count: number;
  // Only an e-ticket win can be tied to a card (see the service).
  cardId: string | null;
  ticketBalanceAfter: number | null;
}

export interface CardInfo {
  cardNumber: string | null;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  isVip: boolean;
}

// A physical ticket / gift carries no card (the reader never sends
// one). We attach it to the closest play that happened BEFORE it, but
// only if that play is recent enough - and the UI labels it "probably".
export const WIN_LINK_WINDOW_MS = 10 * 60 * 1000;
// Same card tapping the same game again this soon is worth a look.
export const FAST_REPEAT_MS = 3 * 60 * 1000;

export function buildTimeline(
  plays: RawPlay[],
  wins: RawWin[],
  cards: Map<string, CardInfo>,
) {
  const blank: CardInfo = {
    cardNumber: null,
    customerId: null,
    customerName: null,
    customerPhone: null,
    isVip: false,
  };
  const info = (cardId: string | null) =>
    (cardId && cards.get(cardId)) || blank;

  // ── plays, oldest first, so "3rd play" and "gap" can be counted ──
  const asc = [...plays].sort((a, b) => a.at.getTime() - b.at.getTime());
  const perCard = new Map<string, number>();
  const lastByCard = new Map<string, number>();
  let prevAt: number | null = null;

  const playEntries = asc.map((p) => {
    const t = p.at.getTime();
    const n = (perCard.get(p.cardId) ?? 0) + 1;
    perCard.set(p.cardId, n);
    const lastSame = lastByCard.get(p.cardId);
    const sameCardGapSeconds =
      lastSame === undefined ? null : Math.round((t - lastSame) / 1000);
    lastByCard.set(p.cardId, t);
    const gapSeconds = prevAt === null ? null : Math.round((t - prevAt) / 1000);
    prevAt = t;
    const c = info(p.cardId);
    return {
      kind: "play" as const,
      id: p.id,
      at: p.at,
      cardId: p.cardId,
      cardNumber: c.cardNumber,
      cardType: p.cardType,
      isStaffCard: p.cardType !== "customer",
      customerId: c.customerId,
      customerName: c.customerName,
      customerPhone: c.customerPhone,
      isVip: c.isVip,
      amount: p.amount,
      mainUsed: p.mainUsed,
      bonusUsed: p.bonusUsed,
      balanceAfter: p.balanceAfter,
      isReversed: p.isReversed,
      reversedAt: p.reversedAt,
      reversedByName: p.reversedByName,
      referenceId: p.referenceId,
      cardPlayNo: n,
      gapSeconds,
      sameCardGapSeconds,
      fastRepeat:
        sameCardGapSeconds !== null &&
        sameCardGapSeconds * 1000 <= FAST_REPEAT_MS,
    };
  });

  // ── wins ──
  const winEntries = wins.map((w) => {
    const base = {
      id: w.id,
      at: w.at,
      count: w.count,
    };
    if (w.ticketType === 0) {
      const c = info(w.cardId);
      return {
        ...base,
        kind: "e_ticket" as const,
        cardId: w.cardId,
        cardNumber: c.cardNumber,
        customerName: c.customerName,
        customerPhone: c.customerPhone,
        ticketBalanceAfter: w.ticketBalanceAfter,
        likelyPlayId: null as string | null,
        likelyCustomerName: null as string | null,
      };
    }
    // physical / gift - find the closest earlier play.
    let likely: (typeof playEntries)[number] | null = null;
    for (const pe of playEntries) {
      const dt = w.at.getTime() - pe.at.getTime();
      if (dt >= 0 && dt <= WIN_LINK_WINDOW_MS) likely = pe; // asc => last wins
      if (dt < 0) break;
    }
    return {
      ...base,
      kind: (w.ticketType === 2 ? "gift" : "physical") as "gift" | "physical",
      cardId: null as string | null,
      cardNumber: null as string | null,
      customerName: null as string | null,
      customerPhone: null as string | null,
      ticketBalanceAfter: null as number | null,
      likelyPlayId: likely ? likely.id : null,
      likelyCustomerName: likely ? likely.customerName : null,
    };
  });

  const timeline = [...playEntries, ...winEntries].sort(
    (a, b) => b.at.getTime() - a.at.getTime(),
  ); // newest first

  return { timeline, playEntries, winEntries };
}

export function summarise(
  plays: RawPlay[],
  wins: RawWin[],
  staffCardPlays: number,
) {
  const paid = plays.filter((p) => p.cardType === "customer");
  const eTickets = wins
    .filter((w) => w.ticketType === 0)
    .reduce((s, w) => s + w.count, 0);
  const physical = wins
    .filter((w) => w.ticketType === 1)
    .reduce((s, w) => s + w.count, 0);
  const gifts = wins
    .filter((w) => w.ticketType === 2)
    .reduce((s, w) => s + w.count, 0);

  const times = plays.map((p) => p.at.getTime());
  const byHour = new Map<number, number>();
  for (const t of times) {
    const h = new Date(t + 5.5 * 3600 * 1000).getUTCHours(); // IST hour
    byHour.set(h, (byHour.get(h) ?? 0) + 1);
  }
  let busiest: { hour: number; plays: number } | null = null;
  for (const [hour, n] of byHour) {
    if (!busiest || n > busiest.plays) busiest = { hour, plays: n };
  }

  return {
    totalPlays: paid.length,
    staffCardPlays,
    uniqueCards: new Set(paid.map((p) => p.cardId)).size,
    revenue: Number(paid.reduce((s, p) => s + p.amount, 0).toFixed(2)),
    reversedPlays: paid.filter((p) => p.isReversed).length,
    eTickets,
    physicalTickets: physical,
    gifts,
    firstTapAt: times.length ? new Date(Math.min(...times)) : null,
    lastTapAt: times.length ? new Date(Math.max(...times)) : null,
    busiestHour: busiest,
  };
}

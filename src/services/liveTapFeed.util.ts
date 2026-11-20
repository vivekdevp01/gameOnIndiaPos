// NEW FILE - src/services/liveTapFeed.util.ts
//
// Pure logic (no database) behind the LIVE TAP FEED report: it takes the
// raw rows for ALL games and turns them into one time-ordered feed
// (newest first). Kept separate from the service so it can be tested on
// its own with plain sample data - same idea as gamePlayTimeline.util.ts,
// which this deliberately does NOT touch.

export interface FeedPlay {
  id: string;
  at: Date;
  cardId: string;
  deviceId: string;
  locationId: string;
  cardType: string; // "customer" | "master" | "technician" | "soft_play_exit" | "party"
  amount: number; // finalAmount
  mainUsed: number;
  bonusUsed: number;
  balanceAfter: number; // main + bonus left on the card after this tap
  isReversed: boolean;
  reversedAt: Date | null;
  reversedByName: string | null;
  referenceId: string | null;
  // party card only: which party this tap belonged to AT THE TIME, and how
  // many plays the card has used / may use on this game right now.
  party?: FeedParty | null;
  partyPlays?: { used: number; max: number | null } | null;
}

export interface FeedParty {
  label: string | null;
  category: string | null; // birthday_party, anniversary ...
  cardCount: number | null;
}

// A light row used only to work out "3rd play today", "same card again
// in 12 s", "spent so far" - it must contain every play of the cards on
// the page from the start of the range up to the newest tap shown.
export interface FeedHistory {
  id: string;
  at: Date;
  cardId: string;
  deviceId: string;
  amount: number;
  isReversed: boolean;
}

export interface FeedWin {
  id: string;
  at: Date;
  deviceId: string;
  locationId: string;
  ticketType: 0 | 1 | 2; // 0 e-ticket, 1 physical, 2 gift
  count: number;
  cardId: string | null; // only an e-ticket win can be tied to a card
  ticketBalanceAfter: number | null;
}

// Plays on a game that a physical ticket / gift may belong to.
export interface FeedLinkPlay {
  id: string;
  at: Date;
  cardId: string;
  deviceId: string;
  cardType: string;
}

export interface FeedCard {
  cardNumber: string | null;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  isVip: boolean;
  cardType?: string;
  partyLabel?: string | null; // the card's CURRENT party label
}

export interface FeedDevice {
  name: string;
  machineNo: string | null;
}

// Same numbers the single-game drill-down uses, so both screens agree.
export const WIN_LINK_WINDOW_MS = 10 * 60 * 1000;
export const FAST_REPEAT_MS = 3 * 60 * 1000;

const round2 = (n: number) => Number(n.toFixed(2));

interface CardStep {
  cardPlayNo: number;
  cardPlayNoThisGame: number;
  spentSoFar: number;
  prevAt: Date | null;
  prevDeviceId: string | null;
  sameGameGapSeconds: number | null;
}

// One pass over each card's own history (oldest -> newest).
export function buildCardSteps(history: FeedHistory[]): Map<string, CardStep> {
  const byCard = new Map<string, FeedHistory[]>();
  for (const h of history) {
    const list = byCard.get(h.cardId);
    if (list) list.push(h);
    else byCard.set(h.cardId, [h]);
  }

  const steps = new Map<string, CardStep>();
  for (const list of byCard.values()) {
    list.sort((a, b) => {
      const d = a.at.getTime() - b.at.getTime();
      return d !== 0 ? d : a.id < b.id ? -1 : 1;
    });
    let n = 0;
    let spent = 0;
    let prev: FeedHistory | null = null;
    const perGame = new Map<string, number>();
    const lastOnGame = new Map<string, number>();
    for (const h of list) {
      n += 1;
      const g = (perGame.get(h.deviceId) ?? 0) + 1;
      perGame.set(h.deviceId, g);
      if (!h.isReversed) spent += h.amount;
      const lastSame = lastOnGame.get(h.deviceId);
      steps.set(h.id, {
        cardPlayNo: n,
        cardPlayNoThisGame: g,
        spentSoFar: round2(spent),
        prevAt: prev ? prev.at : null,
        prevDeviceId: prev ? prev.deviceId : null,
        sameGameGapSeconds:
          lastSame === undefined
            ? null
            : Math.round((h.at.getTime() - lastSame) / 1000),
      });
      lastOnGame.set(h.deviceId, h.at.getTime());
      prev = h;
    }
  }
  return steps;
}

export function buildLiveFeed(input: {
  plays: FeedPlay[];
  history: FeedHistory[];
  wins: FeedWin[];
  linkPlays: FeedLinkPlay[];
  cards: Map<string, FeedCard>;
  devices: Map<string, FeedDevice>;
  locations: Map<string, string>;
}) {
  const { plays, history, wins, linkPlays, cards, devices, locations } = input;

  const blankCard: FeedCard = {
    cardNumber: null,
    customerId: null,
    customerName: null,
    customerPhone: null,
    isVip: false,
  };
  const cardOf = (cardId: string | null) =>
    (cardId && cards.get(cardId)) || blankCard;
  const gameOf = (deviceId: string): FeedDevice =>
    devices.get(deviceId) ?? { name: "Unknown game", machineNo: null };
  const placeOf = (locationId: string) => locations.get(locationId) ?? null;

  const steps = buildCardSteps(history);

  const playEntries = plays.map((p) => {
    const c = cardOf(p.cardId);
    const g = gameOf(p.deviceId);
    const s = steps.get(p.id);
    const prevGap =
      s && s.prevAt
        ? Math.round((p.at.getTime() - s.prevAt.getTime()) / 1000)
        : null;
    const fastRepeat =
      !!s &&
      s.sameGameGapSeconds !== null &&
      s.sameGameGapSeconds * 1000 <= FAST_REPEAT_MS;
    return {
      kind: "play" as const,
      id: p.id,
      at: p.at,
      deviceId: p.deviceId,
      gameName: g.name,
      machineNo: g.machineNo,
      locationId: p.locationId,
      locationName: placeOf(p.locationId),
      cardId: p.cardId,
      cardNumber: c.cardNumber,
      cardType: p.cardType,
      isStaffCard: p.cardType !== "customer" && p.cardType !== "party",
      isParty: p.cardType === "party",
      partyLabel:
        p.cardType === "party"
          ? (p.party?.label ?? c.partyLabel ?? null)
          : null,
      partyCategory:
        p.cardType === "party" ? (p.party?.category ?? null) : null,
      partyCardCount:
        p.cardType === "party" ? (p.party?.cardCount ?? null) : null,
      partyPlays: p.cardType === "party" ? (p.partyPlays ?? null) : null,
      customerId: c.customerId,
      customerName: c.customerName,
      customerPhone: c.customerPhone,
      isVip: c.isVip,
      amount: p.amount,
      mainUsed: p.mainUsed,
      bonusUsed: p.bonusUsed,
      balanceBefore: round2(p.balanceAfter + p.mainUsed + p.bonusUsed),
      balanceAfter: p.balanceAfter,
      isReversed: p.isReversed,
      reversedAt: p.reversedAt,
      reversedByName: p.reversedByName,
      referenceId: p.referenceId,
      // how many times this card has tapped (any game) / on this game
      cardPlayNo: s ? s.cardPlayNo : 1,
      cardPlayNoThisGame: s ? s.cardPlayNoThisGame : 1,
      cardSpentInRange: s ? s.spentSoFar : p.isReversed ? 0 : p.amount,
      // where this card was just before (any game)
      prevTap:
        s && s.prevAt && s.prevDeviceId
          ? {
              gameName: gameOf(s.prevDeviceId).name,
              secondsAgo: prevGap as number,
            }
          : null,
      sameGameGapSeconds: s ? s.sameGameGapSeconds : null,
      fastRepeat,
    };
  });

  // physical / gift wins carry no card, so find the closest earlier play
  // on the SAME game (oldest -> newest so the last match wins).
  const linkAsc = [...linkPlays].sort(
    (a, b) => a.at.getTime() - b.at.getTime(),
  );
  const winEntries = wins.map((w) => {
    const g = gameOf(w.deviceId);
    const base = {
      id: w.id,
      at: w.at,
      deviceId: w.deviceId,
      gameName: g.name,
      machineNo: g.machineNo,
      locationId: w.locationId,
      locationName: placeOf(w.locationId),
      count: w.count,
    };
    if (w.ticketType === 0) {
      const c = cardOf(w.cardId);
      return {
        ...base,
        kind: "e_ticket" as const,
        cardId: w.cardId,
        cardNumber: c.cardNumber,
        customerName: c.customerName,
        customerPhone: c.customerPhone,
        isVip: c.isVip,
        ticketBalanceAfter: w.ticketBalanceAfter,
        likelyPlayId: null as string | null,
        likelyCustomerName: null as string | null,
        likelyCardNumber: null as string | null,
      };
    }
    let likely: FeedLinkPlay | null = null;
    for (const lp of linkAsc) {
      if (lp.deviceId !== w.deviceId) continue;
      const dt = w.at.getTime() - lp.at.getTime();
      if (dt >= 0 && dt <= WIN_LINK_WINDOW_MS) likely = lp;
      if (dt < 0) break;
    }
    const lc = likely ? cardOf(likely.cardId) : null;
    return {
      ...base,
      kind: (w.ticketType === 2 ? "gift" : "physical") as "gift" | "physical",
      cardId: null as string | null,
      cardNumber: null as string | null,
      customerName: null as string | null,
      customerPhone: null as string | null,
      isVip: false,
      ticketBalanceAfter: null as number | null,
      likelyPlayId: likely ? likely.id : null,
      likelyCustomerName: likely
        ? (lc?.customerName ??
          (likely.cardType === "party"
            ? `the ${lc?.partyLabel ?? "party"} party`
            : likely.cardType !== "customer"
              ? "a staff card"
              : null))
        : null,
      likelyCardNumber: lc ? lc.cardNumber : null,
    };
  });

  const entries = [...playEntries, ...winEntries].sort((a, b) => {
    const d = b.at.getTime() - a.at.getTime();
    if (d !== 0) return d;
    return a.id < b.id ? 1 : -1;
  }); // newest first

  return { entries };
}

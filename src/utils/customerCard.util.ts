// Picks which of a customer's cards the customer app should treat as "the"
// card - for showing the balance AND for taking a recharge. One shared rule
// so the two can never disagree.
//
// Why this exists: a customer can legitimately own several card rows (the
// old card is kept as status "lost" after a reissue, and a reissue can even
// happen at a different branch). Sequelize's `customer.Cards` has NO
// guaranteed order, so `Cards[0]` is effectively a coin-flip between the
// old lost card and the new active one. Anything that must act on the live
// card (above all: crediting money) has to choose it explicitly.

type CardLike = {
  status?: string | null;
  cardType?: string | null;
  assignedAt?: Date | string | null;
  createdAt?: Date | string | null;
};

const time = (v: Date | string | null | undefined) =>
  v ? new Date(v).getTime() : 0;

// Most recently assigned first; createdAt breaks ties.
function newestFirst(a: CardLike, b: CardLike) {
  return (
    time(b.assignedAt) - time(a.assignedAt) ||
    time(b.createdAt) - time(a.createdAt)
  );
}

// The card a recharge may be credited to: a normal (money) card that is
// currently "active". Returns null when there is none - callers must refuse
// the recharge rather than fall back to a lost/blocked/expired card.
export function pickActiveCustomerCard<T extends CardLike>(
  cards: T[] | null | undefined,
): T | null {
  const active = (cards ?? []).filter(
    (c) => c.status === "active" && (c.cardType ?? "customer") === "customer",
  );
  active.sort(newestFirst);
  return active[0] ?? null;
}

// The card to DISPLAY: the active one when there is one, otherwise the most
// recent card of any status (so the app can still show "lost"/"blocked").
export function pickDisplayCard<T extends CardLike>(
  cards: T[] | null | undefined,
): T | null {
  return (
    pickActiveCustomerCard(cards) ??
    [...(cards ?? [])].sort(newestFirst)[0] ??
    null
  );
}

// src/utils/eodTenderSplit.ts
//
// ONE place that turns the EOD summary into the Cash / UPI / Card / App /
// Other rows used by the daily WhatsApp message and the daily EOD email.
//
// WHY THIS EXISTS
// The headline "Total Sale" is netTotalCollection =
//     card collection + direct sale + party revenue   (all net of reversals)
// but the rows below it used to come from financial.saleModes, which only
// ever knew about card-collection transactions. So:
//   * Direct Sale (inventory / redemption)  -> missing from every row
//   * Party revenue (booking payments)       -> missing from every row
//   * Split ("MIXED") payments               -> filed under "other", which the
//                                               WhatsApp template has no row for
// and Cash + UPI + Card + App never added up to the Total.
//
// HOW THE ROWS ARE BUILT NOW (they always add up to the Total):
//   App   = everything paid through the customer app (online, no cashier)
//   Cash / UPI / Card = money taken AT THE COUNTER, by the real tender:
//             card collection + direct sale (split payments dealt out into
//             their real Cash/UPI/Card parts) + party payments
//   Other = anything that is not Cash/UPI/Card (normally 0) plus any split
//           payment whose parts were never saved. Shown only when non-zero.
//
// Pure function: no DB, no side effects. financial = summary.financial from
// eodService.getEODSummary().

type Num = number | null | undefined;

const n = (v: Num): number => {
  const x = Number(v ?? 0);
  return Number.isFinite(x) ? x : 0;
};
const r2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100;

export interface TenderSplit {
  cash: number;
  upi: number;
  card: number;
  app: number;
  other: number;
  total: number; // cash + upi + card + app + other
}

export function computeTenderSplit(financial: any): TenderSplit {
  const f = financial ?? {};

  // Counter + app money by real tender (card collection + direct sale,
  // split payments already dealt out into Cash/UPI/Card).
  const t = f.trueByMode?.combined;

  // Party payments are stored lower-case: cash / card / upi.
  const pt = f.partyRevenue?.byTender ?? {};
  const pCash = n(pt.cash?.amount);
  const pUpi = n(pt.upi?.amount);
  const pCard = n(pt.card?.amount);
  const pOther = Object.entries(pt)
    .filter(([k]) => !["cash", "upi", "card"].includes(k))
    .reduce((s, [, v]: [string, any]) => s + n(v?.amount), 0);

  // App (online) money - already net of reversals - and the tender it came in.
  const on = f.bySource?.online;
  const app = n(on?.amount);
  const onCash = n(on?.byMode?.CASH);
  const onUpi = n(on?.byMode?.UPI);
  const onCard = n(on?.byMode?.CARD);
  const onOther = n(on?.byMode?.OTHER);

  if (!t) {
    // Older summary shape: fall back to the previous behaviour so nothing
    // breaks, but still keep the total honest.
    const sm = f.saleModes ?? {};
    const cash = n(sm.cash?.amount);
    const upi = n(sm.upi?.amount);
    const card = n(sm.card?.amount);
    const a = n(sm.app?.amount);
    const total = n(f.netTotalCollection);
    return {
      cash: r2(cash),
      upi: r2(upi),
      card: r2(card),
      app: r2(a),
      other: r2(total - cash - upi - card - a),
      total: r2(total),
    };
  }

  const cash = n(t.CASH) - onCash + pCash;
  const upi = n(t.UPI) - onUpi + pUpi;
  const card = n(t.CARD) - onCard + pCard;
  const other = n(t.other) + n(t.unallocated) - onOther + pOther;

  return {
    cash: r2(cash),
    upi: r2(upi),
    card: r2(card),
    app: r2(app),
    other: r2(other),
    total: r2(cash + upi + card + app + other),
  };
}

// ---------------------------------------------------------------------------
// WhatsApp "eod_daily_sale_report_v2" parameters
// ---------------------------------------------------------------------------
// Template body (Utility), in this exact order:
//   {{1}} branch            {{2}} date              {{3}} Total Sale
//   {{4}} Cash              {{5}} UPI               {{6}} Card
//   {{7}} App & Other       (with a tender detail in brackets when non-zero)
//   {{8}} Cards & Recharges {{9}} Direct Sale & Fees {{10}} Party
//   {{11}} Reversals (money only)
//
// Both groups add up to the Total:
//   Cash + UPI + Card + (App & Other)            = Total Sale
//   Cards & Recharges + Direct Sale & Fees + Party = Total Sale
// Reversals is information only (the Total is already net of it). Game
// reversals move no money, so they are not part of this message.
//
// WhatsApp rejects a parameter that contains a new line, a tab or 4+ spaces
// in a row, so every value here is one plain line.

const fmt = (v: number): string => {
  const x = r2(v);
  // avoid "-0"
  const clean = Object.is(x, -0) || x === 0 ? 0 : x;
  return clean.toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

export function buildEodWhatsappValues(financial: any): {
  total: string;
  cash: string;
  upi: string;
  card: string;
  appAndOther: string;
  cardsAndRecharges: string;
  directSaleAndFees: string;
  party: string;
  reversals: string;
} {
  const f = financial ?? {};
  const split = computeTenderSplit(f);

  // App & Other detail: how the app money was paid, plus anything that is
  // not Cash/UPI/Card. Shown in brackets only when there is something.
  const on = f.bySource?.online?.byMode ?? {};
  const appUpi = n(on.UPI);
  const appCard = n(on.CARD);
  const appCash = n(on.CASH);
  const appAndOtherTotal = split.app + split.other;
  const detailOther = appAndOtherTotal - appUpi - appCard - appCash;
  const parts: string[] = [];
  if (Math.abs(appUpi) >= 0.005) parts.push(`UPI ${fmt(appUpi)}`);
  if (Math.abs(appCard) >= 0.005) parts.push(`Card ${fmt(appCard)}`);
  if (Math.abs(appCash) >= 0.005) parts.push(`Cash ${fmt(appCash)}`);
  if (Math.abs(detailOther) >= 0.005) parts.push(`Other ${fmt(detailOther)}`);
  const appAndOther =
    Math.abs(appAndOtherTotal) < 0.005 || parts.length === 0
      ? fmt(appAndOtherTotal)
      : `${fmt(appAndOtherTotal)} (${parts.join(" · ")})`;

  return {
    total: fmt(split.total),
    cash: fmt(split.cash),
    upi: fmt(split.upi),
    card: fmt(split.card),
    appAndOther,
    cardsAndRecharges: fmt(n(f.cardCollection?.total)),
    directSaleAndFees: fmt(n(f.directSale?.total)),
    party: fmt(n(f.partyRevenue?.total)),
    reversals: fmt(n(f.moneySaleReversedTotal)),
  };
}

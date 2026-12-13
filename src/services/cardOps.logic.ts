/**
 * Pure rules (no DB, no Express) for Merge + Replace-faulty-card.
 * Everything that decides "is this allowed / what will the result be"
 * lives here so it can be unit-tested without MySQL.
 */

export type Role = "tenant_super_admin" | "location_admin" | "cashier" | string;

export interface CardLike {
  id: string;
  rfidUid: string;
  cardType: string; // customer | party | master | technician | soft_play_exit
  status: string; // active | unassigned | lost | blocked | expired
  customerId: string | null;
  customerPhone?: string | null;
  customerName?: string | null;
  mainBalance: string | number;
  bonusBalance: string | number;
  ticketBalance: number;
  timePlayBalance: string | number;
  expireDate?: string | null; // YYYY-MM-DD
  issuedLocationId: string;
}

export const MAX_MERGE_SOURCES = 10;

const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Last 10 digits - "+91 98765-43210" and "9876543210" are the same phone. */
export function normalizePhone(p?: string | null): string {
  const d = String(p ?? "").replace(/\D/g, "");
  return d.length > 10 ? d.slice(-10) : d;
}

export interface MergePlanInput {
  role: Role;
  allowedLocationIds: string[]; // creator.locationIds
  target: CardLike;
  sources: CardLike[];
  todayISO: string; // IST date, YYYY-MM-DD
  confirmDifferentPhone?: boolean;
  reason?: string | null;
}

export interface MergePlan {
  ok: boolean;
  errors: string[];
  warnings: string[];
  totals: {
    mainBalance: string;
    bonusBalance: string;
    ticketBalance: number;
    timePlayBalance: string;
  };
  added: { main: string; bonus: string; tickets: number; timePlay: string };
  crossCustomer: boolean;
  differentPhone: boolean;
}

export function planMerge(i: MergePlanInput): MergePlan {
  const errors: string[] = [];
  const warnings: string[] = [];
  const isSuper = i.role === "tenant_super_admin";
  const { target, sources } = i;

  if (!sources.length) errors.push("Pick at least one card to merge away");
  if (sources.length > MAX_MERGE_SOURCES)
    errors.push(`At most ${MAX_MERGE_SOURCES} cards can be merged at once`);

  const ids = new Set<string>();
  for (const s of sources) {
    if (ids.has(s.id)) errors.push(`Card ${s.rfidUid} is selected twice`);
    ids.add(s.id);
    if (s.id === target.id)
      errors.push("The surviving card can't also be merged away");
  }

  // ---- target
  if (target.cardType !== "customer")
    errors.push(`${target.rfidUid}: only customer cards can be merged`);
  if (target.status !== "active")
    errors.push(
      `Surviving card ${target.rfidUid} is ${target.status} - it must be active`,
    );
  if (!target.customerId)
    errors.push(`Surviving card ${target.rfidUid} has no customer on it`);
  if (target.expireDate && target.expireDate < i.todayISO)
    errors.push(
      `Surviving card ${target.rfidUid} expired on ${target.expireDate} - extend it before merging`,
    );

  // ---- sources
  for (const s of sources) {
    if (s.cardType !== "customer")
      errors.push(`${s.rfidUid}: only customer cards can be merged`);
    if (s.status !== "active")
      errors.push(
        s.status === "unassigned"
          ? `${s.rfidUid} is a blank card - nothing to merge`
          : `${s.rfidUid} is ${s.status} - only active cards can be merged away`,
      );
    if (!s.customerId) errors.push(`${s.rfidUid} has no customer on it`);
    if (s.expireDate && s.expireDate < i.todayISO && !isSuper)
      errors.push(
        `${s.rfidUid} expired on ${s.expireDate} - only the owner/super admin can merge an expired card`,
      );
    if (n(s.mainBalance) < 0 || n(s.bonusBalance) < 0)
      warnings.push(
        `${s.rfidUid} has a negative balance - it will be carried over as is`,
      );
  }

  // ---- branches
  const all = [target, ...sources];
  const withCustomer = all.filter((c) => !!c.customerId);
  // Customers belong to the whole business: any branch can look them up, recharge
  // them and so merge their cards. Different branches are only a heads-up.
  if (new Set(all.map((c) => c.issuedLocationId)).size > 1)
    warnings.push(
      "These cards were issued at different branches - they will all be joined on one card",
    );

  // ---- customers / phone
  const customerIds = new Set(withCustomer.map((c) => c.customerId));
  const crossCustomer = customerIds.size > 1;
  let differentPhone = false;
  if (crossCustomer) {
    const phones = new Set(
      withCustomer.map((c) => normalizePhone(c.customerPhone)),
    );
    if (phones.has("")) {
      differentPhone = true;
    } else {
      differentPhone = phones.size > 1;
    }
    if (differentPhone) {
      if (isSuper || i.role === "location_admin") {
        if (!i.confirmDifferentPhone)
          errors.push(
            "These cards belong to customers with DIFFERENT phone numbers. A manager must tick the confirmation and give a reason.",
          );
        else if (!i.reason || i.reason.trim().length < 5)
          errors.push(
            "A reason (min 5 characters) is required to merge cards of different phone numbers",
          );
      } else {
        errors.push(
          "Cards of different phone numbers can only be merged by a manager or the owner",
        );
      }
    } else {
      warnings.push(
        "Cards were under separate customer profiles with the same phone - they will be joined under the surviving card's customer",
      );
    }
  }

  const add = sources.reduce(
    (a, s) => ({
      main: a.main + n(s.mainBalance),
      bonus: a.bonus + n(s.bonusBalance),
      tickets: a.tickets + n(s.ticketBalance),
      timePlay: a.timePlay + n(s.timePlayBalance),
    }),
    { main: 0, bonus: 0, tickets: 0, timePlay: 0 },
  );

  return {
    ok: errors.length === 0,
    errors: [...new Set(errors)],
    warnings,
    totals: {
      mainBalance: r2(n(target.mainBalance) + add.main).toFixed(2),
      bonusBalance: r2(n(target.bonusBalance) + add.bonus).toFixed(2),
      ticketBalance: n(target.ticketBalance) + add.tickets,
      timePlayBalance: r2(n(target.timePlayBalance) + add.timePlay).toFixed(2),
    },
    added: {
      main: r2(add.main).toFixed(2),
      bonus: r2(add.bonus).toFixed(2),
      tickets: add.tickets,
      timePlay: r2(add.timePlay).toFixed(2),
    },
    crossCustomer,
    differentPhone,
  };
}

/* ─────────────── merge into a NEW blank card (= a reissue) ───────────────
 * Customer brings 2-3 cards and wants ONE fresh card. That is a reissue, so
 * the tenant's reissue fee applies (unless waived with a reason).
 * Merging into a card the customer ALREADY has stays free (planMerge).
 */

export interface ReissueFeeInput {
  tenantMinimum: number; // tenant.cardReissueFee (default 50)
  feeAmount?: number | null; // what the cashier typed; null = tenant fee
  waive?: boolean;
  waiveReason?: string | null;
  paymentMode?: string | null;
}
export interface ReissueFeePlan {
  fee: number;
  waived: boolean;
  errors: string[];
}

export function planReissueFee(i: ReissueFeeInput): ReissueFeePlan {
  const errors: string[] = [];
  const min = r2(n(i.tenantMinimum));
  if (i.waive) {
    if (!i.waiveReason || i.waiveReason.trim().length < 5)
      errors.push("Give a reason (min 5 characters) to waive the reissue fee");
    return { fee: 0, waived: true, errors };
  }
  const fee = r2(i.feeAmount == null ? min : n(i.feeAmount));
  if (fee < 0) errors.push("Fee can't be negative");
  if (fee > 0 && fee < min)
    errors.push(
      `Reissue fee cannot be less than \u20b9${min} - waive it (with a reason) or charge at least the minimum`,
    );
  if (fee > 0 && !i.paymentMode)
    errors.push("Pick how the reissue fee is being paid (Cash / UPI / Card)");
  // A tenant fee of 0 means "no fee": nothing to collect, not a waiver.
  return { fee, waived: fee === 0 && min > 0, errors };
}

export interface MergeIntoNewInput {
  role: Role;
  allowedLocationIds: string[];
  primary: CardLike; // keeps the customer, expiry and category
  others: CardLike[]; // the other existing cards, merged away
  newRfid: string;
  newCard: CardLike | null; // null = RFID not in the system yet
  todayISO: string;
  confirmDifferentPhone?: boolean;
  reason?: string | null;
  fee: ReissueFeeInput;
}
export interface MergeIntoNewPlan extends MergePlan {
  fee: number;
  feeWaived: boolean;
}

export function planMergeIntoNew(i: MergeIntoNewInput): MergeIntoNewPlan {
  const isSuper = i.role === "tenant_super_admin";
  const extra: string[] = [];

  if (i.others.length < 1)
    extra.push(
      "Pick at least 2 cards to merge into a new card. For a single card use Reissue.",
    );
  if (i.others.length + 1 > MAX_MERGE_SOURCES)
    extra.push(`At most ${MAX_MERGE_SOURCES} cards can be merged at once`);

  const base = planMerge({
    role: i.role,
    allowedLocationIds: i.allowedLocationIds,
    target: i.primary,
    sources: i.others.length ? i.others : [],
    todayISO: i.todayISO,
    confirmDifferentPhone: i.confirmDifferentPhone,
    reason: i.reason,
  });
  // planMerge's own "pick at least one" message is replaced by ours.
  const errors = base.errors.filter(
    (e) => e !== "Pick at least one card to merge away",
  );
  errors.push(...extra);

  const rfid = (i.newRfid ?? "").trim();
  if (!rfid) errors.push("Tap or type the new card's number");
  const all = [i.primary, ...i.others];
  if (rfid && all.some((c) => c.rfidUid === rfid))
    errors.push(
      "The new card must be a different card from the ones being merged",
    );
  if (i.newCard) {
    if (i.newCard.status !== "unassigned")
      errors.push(
        `New card ${i.newCard.rfidUid} is already in use (${i.newCard.status}) - use a blank card`,
      );
    if (
      !isSuper &&
      i.newCard.issuedLocationId &&
      i.newCard.issuedLocationId !== i.primary.issuedLocationId
    )
      errors.push("The new card belongs to a different branch");
  }

  const fee = planReissueFee(i.fee);
  errors.push(...fee.errors);

  return {
    ...base,
    ok: errors.length === 0,
    errors: [...new Set(errors)],
    fee: fee.fee,
    feeWaived: fee.waived,
  };
}

/* ───────────────────────── replace faulty game card ───────────────────── */

export const REPLACE_REASONS = [
  "faulty",
  "damaged",
  "not_reading",
  "other",
] as const;
export type ReplaceReason = (typeof REPLACE_REASONS)[number];

export interface EntitlementLike {
  deviceId: string | null;
  maxPlays: number | null;
  playsUsed: number;
}

export interface ReplacePlanInput {
  role: Role;
  allowedLocationIds: string[];
  oldCard: CardLike & {
    partyId?: string | null;
    expiresAt?: Date | string | null;
  };
  newCard: (CardLike & { cardType: string }) | null; // null = brand-new RFID
  newRfid: string;
  entitlements: EntitlementLike[]; // ACTIVE entitlements of the old card
  party?: { id: string; status: string; settledAt?: Date | null } | null;
  reason: string;
  remarks?: string | null;
  now: Date;
}

export interface ReplacePlan {
  ok: boolean;
  errors: string[];
  warnings: string[];
  entitlements: EntitlementLike[];
  expiresAt: Date | null;
}

export const GAME_CARD_TYPES = [
  "party",
  "master",
  "technician",
  "soft_play_exit",
];

export function planReplace(i: ReplacePlanInput): ReplacePlan {
  const errors: string[] = [];
  const warnings: string[] = [];
  const o = i.oldCard;
  const isSuper = i.role === "tenant_super_admin";

  if (!(REPLACE_REASONS as readonly string[]).includes(i.reason))
    errors.push("Pick a reason (faulty / damaged / not reading / other)");
  if (i.reason === "other" && (!i.remarks || i.remarks.trim().length < 3))
    errors.push("Please describe the problem (min 3 characters)");

  if (!GAME_CARD_TYPES.includes(o.cardType)) {
    errors.push(
      `${o.rfidUid} is a normal customer card - use "Reissue card" for it (that carries the balance)`,
    );
  }
  if (o.status === "lost")
    errors.push(`${o.rfidUid} is already replaced / marked lost`);
  else if (o.status !== "active")
    errors.push(
      `${o.rfidUid} is ${o.status} - only an active card can be replaced`,
    );

  // a customer's card can be replaced at any branch; party/game cards stay with their own branch
  if (
    !isSuper &&
    o.cardType !== "customer" &&
    !i.allowedLocationIds.includes(o.issuedLocationId)
  )
    errors.push("This card belongs to a branch you don't manage");

  if (!i.newRfid || !i.newRfid.trim())
    errors.push("Tap or type the new card's number");
  if (i.newRfid && i.newRfid.trim() === o.rfidUid)
    errors.push("The new card can't be the same card");

  if (i.newCard) {
    if (i.newCard.status !== "unassigned")
      errors.push(
        `New card ${i.newCard.rfidUid} is already in use (${i.newCard.status}) - use a blank card`,
      );
    if (
      i.newCard.issuedLocationId &&
      i.newCard.issuedLocationId !== o.issuedLocationId
    )
      errors.push("The new card belongs to a different branch");
  }

  // party: replacing must NEVER touch the bill - but it must be an open party
  if (o.cardType === "party") {
    if (!o.partyId)
      warnings.push(
        "This party card isn't linked to a party - only the card will be swapped",
      );
    if (i.party) {
      if (i.party.status === "voided") errors.push("This party is voided");
      if (i.party.settledAt)
        errors.push(
          "This party is already settled/closed - nothing to replace",
        );
    }
  }

  let expiresAt: Date | null = null;
  if (o.expiresAt) {
    expiresAt = new Date(o.expiresAt);
    if (expiresAt.getTime() <= i.now.getTime()) {
      if (isSuper)
        warnings.push(
          "This card's time had already expired - the new card gets the same (expired) time",
        );
      else
        errors.push(
          "This card has already expired - ask the owner to replace it",
        );
    }
  }

  if (!i.entitlements.length && o.cardType !== "master")
    errors.push("This card has no active games to move over");

  return {
    ok: errors.length === 0,
    errors: [...new Set(errors)],
    warnings,
    // plays are COPIED as-is: used plays stay used, so the replacement can
    // never be used to get extra free plays.
    entitlements: i.entitlements.map((e) => ({
      deviceId: e.deviceId,
      maxPlays: e.maxPlays,
      playsUsed: e.playsUsed,
    })),
    expiresAt,
  };
}

/** Bulk reboot - decide which devices can actually be told to restart. */
export interface RebootCandidate {
  id: string;
  name: string;
  deviceId: string | null;
  locationId: string;
  status: string;
}
export function splitRebootable(
  devs: RebootCandidate[],
  opts: { onlyActive: boolean },
) {
  const ok: RebootCandidate[] = [];
  const skipped: { id: string; name: string; reason: string }[] = [];
  for (const d of devs) {
    if (!d.deviceId)
      skipped.push({ id: d.id, name: d.name, reason: "No reader ID yet" });
    else if (opts.onlyActive && d.status !== "active")
      skipped.push({ id: d.id, name: d.name, reason: "Device is disabled" });
    else ok.push(d);
  }
  return { ok, skipped };
}

import { Op } from "sequelize";
import eodService from "./eod.service";
import emailService from "./email.service";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import WalletTransaction from "../db/models/walletTransaction";
import PeriodicReportSetting from "../db/models/periodicReportSetting";
import PeriodicReportLog from "../db/models/periodicReportLog";
import { buildEODPdfBuffer } from "../utils/eodPdfServer";
import { computeTenderSplit } from "../utils/eodTenderSplit";
import { istStart, istEnd } from "../utils/date.util";

/**
 * Automatic Monthly / Quarterly / Yearly sale reports.
 *
 *  - Periods are calendar periods in India time: last month, last quarter
 *    (Jan-Mar, Apr-Jun, Jul-Sep, Oct-Dec) and last year (Jan-Dec).
 *  - A period is sent on the day after it ends, at the configured IST time.
 *  - Catch-up: if the server was down at that time the report still goes out
 *    on the next tick (up to CATCHUP_DAYS later); the log guarantees it is
 *    never sent twice for the same period + channel.
 *  - Nothing historical is ever sent: a period only counts if its send date is
 *    on/after the day the settings were switched on (active_since).
 *  - Memory safe: the EOD engine loads every transaction of the range into
 *    memory, so big ranges are split into months (then days) and only the
 *    additive totals are merged. The PDF attachment is only built when the
 *    whole period fits in one go.
 */

export type ReportKind = "monthly" | "quarterly" | "yearly";
export const REPORT_KINDS: ReportKind[] = ["monthly", "quarterly", "yearly"];

const CATCHUP_DAYS = 7;
const MAX_FAILED_ATTEMPTS = 3;
const FULL_MAX_ROWS = Number(process.env.PERIODIC_FULL_MAX_ROWS) || 60000;

// ───────────────────────── date helpers (all IST yyyy-mm-dd) ─────────────────────────
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MON3 = MONTHS.map((m) => m.slice(0, 3));

export function istTodayStr(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
export function istHHMM(now = new Date()): string {
  const s = now.toLocaleString("en-US", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
  const [h, m] = s.split(":");
  return `${h === "24" ? "00" : h}:${m}`;
}
function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}
function lastDayOfMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export interface Period {
  kind: ReportKind;
  start: string;
  end: string;
  label: string; // "November 2026" | "Q3 2026 (Jul - Sep)" | "2026"
  shortLabel: string;
}

/** The period that ended most recently, `back` periods before that. */
export function lastCompletedPeriod(
  kind: ReportKind,
  today: string,
  back = 0,
): Period {
  const [ty, tm] = today.split("-").map(Number);
  if (kind === "monthly") {
    let y = ty;
    let m = tm - 1 - back;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    return {
      kind,
      start: ymd(y, m, 1),
      end: ymd(y, m, lastDayOfMonth(y, m)),
      label: `${MONTHS[m - 1]} ${y}`,
      shortLabel: `${MON3[m - 1]} ${y}`,
    };
  }
  if (kind === "quarterly") {
    let q = Math.floor((tm - 1) / 3) - 1 - back; // 0..3 of previous quarter
    let y = ty;
    while (q < 0) {
      q += 4;
      y -= 1;
    }
    const sm = q * 3 + 1;
    const em = sm + 2;
    return {
      kind,
      start: ymd(y, sm, 1),
      end: ymd(y, em, lastDayOfMonth(y, em)),
      label: `Q${q + 1} ${y} (${MON3[sm - 1]} - ${MON3[em - 1]})`,
      shortLabel: `Q${q + 1} ${y}`,
    };
  }
  const y = ty - 1 - back;
  return {
    kind,
    start: ymd(y, 1, 1),
    end: ymd(y, 12, 31),
    label: `${y}`,
    shortLabel: `${y}`,
  };
}

const KIND_TITLE: Record<ReportKind, string> = {
  monthly: "Monthly Sale Report",
  quarterly: "Quarterly Sale Report",
  yearly: "Yearly Sale Report",
};

// ───────────────────────── compact (additive) report numbers ─────────────────────────
const NUM_KEYS = [
  "net",
  "gross",
  "cash",
  "upi",
  "card",
  "app",
  "other",
  "appUpi",
  "appCard",
  "appCash",
  "cardsTotal",
  "directSaleTotal",
  "partyTotal",
  "partyCount",
  "newCardAmount",
  "newCardCount",
  "rechargeAmount",
  "rechargeCount",
  "inventory",
  "redemption",
  "reissue",
  "reversalAmount",
  "reversalCount",
  "gameReversalAmount",
  "gameReversalCount",
  "plays",
  "discountAmount",
  "discountCount",
] as const;
export type Compact = Record<(typeof NUM_KEYS)[number], number>;

const num = (v: any): number => {
  const x = Number(v ?? 0);
  return Number.isFinite(x) ? x : 0;
};
const emptyCompact = (): Compact =>
  Object.fromEntries(NUM_KEYS.map((k) => [k, 0])) as Compact;

function toCompact(summary: any): Compact {
  const f = summary?.financial ?? {};
  const split = computeTenderSplit(f);
  const on = f.bySource?.online?.byMode ?? {};
  const kind = f.cardCollection?.byKind;
  const ct = f.directSale?.categoryTotals;
  return {
    net: num(f.netTotalCollection),
    gross: num(f.totalCollection),
    cash: split.cash,
    upi: split.upi,
    card: split.card,
    app: split.app,
    other: split.other,
    appUpi: num(on.UPI),
    appCard: num(on.CARD),
    appCash: num(on.CASH),
    cardsTotal: num(f.cardCollection?.total),
    directSaleTotal: num(f.directSale?.total),
    partyTotal: num(f.partyRevenue?.total),
    partyCount: num(summary?.parties?.totals?.count),
    newCardAmount: num(kind?.newCard?.netAmount),
    newCardCount: num(kind?.newCard?.netCount),
    rechargeAmount: num(kind?.recharge?.netAmount),
    rechargeCount: num(kind?.recharge?.netCount),
    inventory: num(ct?.inventory?.total),
    redemption: num(ct?.redemption?.total),
    reissue: num(ct?.reissue?.total),
    reversalAmount: num(f.moneySaleReversedTotal),
    reversalCount: num(f.moneySaleReversedCount),
    gameReversalAmount: num(f.gameReversalTotal),
    gameReversalCount: num(f.gameReversalCount),
    plays: (summary?.gameReport ?? []).reduce(
      (s: number, g: any) => s + num(g.playCount),
      0,
    ),
    discountAmount: num(f.discountBreakdown?.totals?.discountAmount),
    discountCount: num(f.discountBreakdown?.totals?.count),
  };
}
function addCompact(a: Compact, b: Compact): Compact {
  const out = emptyCompact();
  for (const k of NUM_KEYS) out[k] = a[k] + b[k];
  return out;
}

const inr = (n: number) =>
  num(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const SUPER = (tenantId: string) => ({
  tenantId,
  role: "tenant_super_admin",
  locationIds: [] as string[],
});

// split [start,end] into calendar-month pieces
function monthPieces(start: string, end: string): [string, string][] {
  const out: [string, string][] = [];
  let cur = start;
  while (cur <= end) {
    const [y, m] = cur.split("-").map(Number);
    const monthEnd = ymd(y, m, lastDayOfMonth(y, m));
    out.push([cur, monthEnd < end ? monthEnd : end]);
    cur = addDays(monthEnd, 1);
  }
  return out;
}
function dayPieces(start: string, end: string): [string, string][] {
  const out: [string, string][] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push([d, d]);
  return out;
}

async function countRows(
  tenantId: string,
  locationId: string | null,
  start: string,
  end: string,
): Promise<number> {
  return WalletTransaction.count({
    where: {
      tenantId,
      createdAt: { [Op.between]: [istStart(start), istEnd(end)] },
      ...(locationId ? { locationId } : {}),
    },
  });
}

/**
 * Totals for a range, never loading more than FULL_MAX_ROWS rows at once.
 * `full` is the complete EOD summary (for the PDF) - only when it fit.
 */
export async function compactForRange(
  tenantId: string,
  locationId: string | null,
  start: string,
  end: string,
  wantFull: boolean,
): Promise<{ compact: Compact; full: any | null }> {
  const run = async (s: string, e: string) =>
    eodService.getEODSummary(SUPER(tenantId), {
      locationId: locationId ?? undefined,
      startDate: s,
      endDate: e,
      compareToPrevious: false,
    });
  const rows = await countRows(tenantId, locationId, start, end);
  if (rows <= FULL_MAX_ROWS) {
    const summary = await run(start, end);
    return { compact: toCompact(summary), full: wantFull ? summary : null };
  }
  let total = emptyCompact();
  for (const [ms, me] of monthPieces(start, end)) {
    const monthRows = await countRows(tenantId, locationId, ms, me);
    const pieces: [string, string][] =
      monthRows <= FULL_MAX_ROWS ? [[ms, me]] : dayPieces(ms, me);
    for (const [ps, pe] of pieces) {
      total = addCompact(total, toCompact(await run(ps, pe)));
    }
  }
  return { compact: total, full: null };
}

// ───────────────────────── scope + settings helpers ─────────────────────────
export const scopeKeyOf = (locationId: string | null) => locationId ?? "ALL";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (e: string) => EMAIL_REGEX.test(e.trim());
export const cleanDigits = (n: string) => String(n).replace(/[^0-9]/g, "");

async function branchNameOf(
  tenantId: string,
  locationId: string | null,
): Promise<string> {
  if (!locationId) return "All Branches";
  const loc = await Location.findOne({ where: { id: locationId, tenantId } });
  return loc?.name ?? "Branch";
}

async function writeLog(
  setting: { tenantId: string; locationId: string | null; scopeKey: string },
  period: Period,
  channel: "email" | "whatsapp",
  status: "sent" | "failed",
  trigger: "auto" | "test",
  recipientsCount: number,
  error?: string,
) {
  await PeriodicReportLog.create({
    tenantId: setting.tenantId,
    locationId: setting.locationId,
    scopeKey: setting.scopeKey,
    kind: period.kind,
    periodStart: period.start,
    periodEnd: period.end,
    channel,
    status,
    triggerType: trigger,
    recipientsCount,
    error: error ? error.slice(0, 480) : null,
  });
}

// ───────────────────────── sending ─────────────────────────
class PeriodicReportService {
  private running = false;

  /** Called every minute by the scheduler. */
  async runDueSends(): Promise<{ checked: number; sent: number }> {
    if (this.running) return { checked: 0, sent: 0 }; // a long yearly report must not overlap itself
    this.running = true;
    try {
      const today = istTodayStr();
      const nowHHMM = istHHMM();
      const settings = await PeriodicReportSetting.findAll({
        where: {
          [Op.and]: [
            {
              [Op.or]: [
                { monthlyEnabled: true },
                { quarterlyEnabled: true },
                { yearlyEnabled: true },
              ],
            },
            { emailEnabled: true },
          ],
        },
      });
      if (!settings.length) return { checked: 0, sent: 0 };
      const internal = new Set(
        (
          await Tenant.findAll({
            where: {
              id: { [Op.in]: [...new Set(settings.map((s) => s.tenantId))] },
              isInternal: true,
            },
            attributes: ["id"],
          })
        ).map((t) => t.id),
      );
      let sent = 0;
      let checked = 0;
      for (const s of settings) {
        if (!internal.has(s.tenantId)) continue;
        for (const kind of REPORT_KINDS) {
          if (!(s as any)[`${kind}Enabled`]) continue;
          const period = lastCompletedPeriod(kind, today);
          const dueDate = addDays(period.end, 1);
          const due =
            today > dueDate || (today === dueDate && nowHHMM >= s.sendTime);
          if (!due) continue;
          if (dueDate < s.activeSince) continue; // never send history
          if (today > addDays(dueDate, CATCHUP_DAYS)) continue; // too late
          checked++;
          try {
            if (await this.sendForSetting(s, period, "auto")) sent++;
          } catch (err) {
            console.error(
              `[Periodic report] ${kind} ${period.label} failed for ${s.scopeKey}:`,
              err,
            );
          }
        }
      }
      return { checked, sent };
    } finally {
      this.running = false;
    }
  }

  /** channel already done (or given up) for this period? */
  private async channelDone(
    s: PeriodicReportSetting,
    period: Period,
    channel: "email" | "whatsapp",
  ): Promise<boolean> {
    const logs = await PeriodicReportLog.findAll({
      where: {
        tenantId: s.tenantId,
        scopeKey: s.scopeKey,
        kind: period.kind,
        periodStart: period.start,
        channel,
        triggerType: "auto",
      },
      attributes: ["status"],
    });
    if (logs.some((l) => l.status === "sent")) return true;
    return (
      logs.filter((l) => l.status === "failed").length >= MAX_FAILED_ATTEMPTS
    );
  }

  async sendForSetting(
    s: PeriodicReportSetting,
    period: Period,
    trigger: "auto" | "test",
  ): Promise<boolean> {
    const emails =
      trigger === "test" || s.emailEnabled
        ? (s.emailRecipients ?? []).filter((e) => !!e && isEmail(e))
        : [];
    const doEmail =
      emails.length > 0 &&
      (trigger === "test" || !(await this.channelDone(s, period, "email")));
    if (!doEmail) return false;

    const tenant = await Tenant.findByPk(s.tenantId);
    const branch = await branchNameOf(s.tenantId, s.locationId);
    // the period right before this one (relative to `period`, not to today)
    const prev = lastCompletedPeriod(period.kind, addDays(period.end, 1), 1);
    const cur = await compactForRange(
      s.tenantId,
      s.locationId,
      period.start,
      period.end,
      doEmail,
    );
    const before = await compactForRange(
      s.tenantId,
      s.locationId,
      prev.start,
      prev.end,
      false,
    );
    const changePct =
      before.compact.gross > 0
        ? Number(
            (
              ((cur.compact.gross - before.compact.gross) /
                before.compact.gross) *
              100
            ).toFixed(1),
          )
        : null;

    let anySent = false;
    if (doEmail) {
      try {
        let pdfBuffer: Buffer | undefined;
        if (cur.full) {
          try {
            pdfBuffer = await buildEODPdfBuffer({
              tenantName: tenant?.name || "GameOn India",
              tenantLogoUrl: tenant?.logoUrl || null,
              tenantColor: tenant?.primaryColor || "#3E63FF",
              dateRangeLabel: `${period.start} to ${period.end}`,
              branchLabel: branch,
              data: cur.full,
            });
          } catch (err) {
            console.error("[Periodic report] PDF build failed:", err);
          }
        }
        await emailService.sendPeriodicReportEmail(emails, {
          tenantName: tenant?.name || "GameOn India",
          tenantLogoUrl: tenant?.logoUrl || null,
          primaryColor: tenant?.primaryColor,
          title: KIND_TITLE[period.kind],
          periodLabel: period.label,
          rangeLabel: `${period.start} to ${period.end}`,
          branchLabel: branch,
          values: this.emailValues(cur.compact, changePct, prev.label),
          pdfBuffer,
          pdfFileName: `${period.kind}-sale-report-${branch.replace(/\s+/g, "-")}-${period.start}_to_${period.end}.pdf`,
          supportEmail: tenant?.supportEmail,
          website: "https://www.gameonplay.in",
        });
        await writeLog(s, period, "email", "sent", trigger, emails.length);
        anySent = true;
      } catch (err: any) {
        await writeLog(
          s,
          period,
          "email",
          "failed",
          trigger,
          emails.length,
          err?.message || String(err),
        );
        if (trigger === "test") throw err;
      }
    }
    return anySent;
  }

  private emailValues(c: Compact, changePct: number | null, prevLabel: string) {
    const total = c.cash + c.upi + c.card + c.app + c.other;
    const max = Math.max(c.cash, c.upi, c.card, c.app, c.other, 1);
    const mode = (label: string, v: number) => ({
      label,
      amount: inr(v),
      pct: Math.max(0, Math.round((v / max) * 100)),
      show: Math.abs(v) >= 0.005,
    });
    return {
      netAmount: inr(c.net),
      grossAmount: inr(c.gross),
      hasGrossDifference: Math.abs(c.gross - c.net) >= 0.5,
      collectionTotal: inr(total),
      modes: [
        mode("Cash", c.cash),
        mode("UPI", c.upi),
        mode("Card", c.card),
        mode("App / Online", c.app),
        mode("Other", c.other),
      ].filter((m) => m.show),
      cardsTotal: inr(c.cardsTotal),
      newCardCount: c.newCardCount,
      newCardAmount: inr(c.newCardAmount),
      rechargeCount: c.rechargeCount,
      rechargeAmount: inr(c.rechargeAmount),
      directSaleTotal: inr(c.directSaleTotal),
      hasDirectSale: c.directSaleTotal > 0,
      inventory: inr(c.inventory),
      redemption: inr(c.redemption),
      reissue: inr(c.reissue),
      partyTotal: inr(c.partyTotal),
      partyCount: c.partyCount,
      hasParty: c.partyCount > 0 || c.partyTotal > 0,
      plays: c.plays.toLocaleString("en-IN"),
      hasReversal: c.reversalAmount > 0,
      reversalAmount: inr(c.reversalAmount),
      reversalCount: c.reversalCount,
      reversalPlural: c.reversalCount !== 1,
      hasGameReversal: c.gameReversalCount > 0,
      gameReversalCount: c.gameReversalCount,
      hasDiscount: c.discountAmount > 0,
      discountAmount: inr(c.discountAmount),
      discountCount: c.discountCount,
      hasComparison: changePct !== null,
      comparisonUp: (changePct ?? 0) >= 0,
      comparisonPct: changePct === null ? null : Math.abs(changePct),
      previousLabel: prevLabel,
    };
  }
}

export default new PeriodicReportService();

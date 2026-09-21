// services/eodEmail.service.ts
//
// Internal-tenant-only - enforced in runDueSends() below (only
// Tenant rows with isInternal: true are ever queried). Called by the
// scheduler's per-minute tick (see cron/scheduler.ts), which matches
// each internal-tenant location's own eod_email_send_time against
// the current minute.
import { Op } from "sequelize";
import eodService from "./eod.service";
import emailService from "./email.service";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import { buildEODPdfBuffer } from "../utils/eodPdfServer";

function currentHHMM(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}
function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}
// "22:00" -> "10:00 PM"
function formatTimeLabel(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (isNaN(h) || isNaN(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

class EodEmailService {
  async runDueSends() {
    const nowHHMM = currentHHMM();
    const today = todayISODate();

    const locations = await Location.findAll({
      where: {
        eodEmailEnabled: true,
        eodEmailSendTime: nowHHMM,
        [Op.or]: [
          { eodEmailLastSentDate: null },
          { eodEmailLastSentDate: { [Op.lt]: today } },
        ],
      },
      include: [{ model: Tenant, where: { isInternal: true }, required: true }],
    });

    if (locations.length === 0) return { checked: 0, sent: 0 };

    let sent = 0;
    for (const loc of locations) {
      try {
        await this.sendForLocation(loc.tenantId, loc.id);
        sent++;
      } catch (err) {
        console.error(
          `[EOD Email] Failed for location ${loc.id} (${loc.name}):`,
          err,
        );
      }
    }
    return { checked: locations.length, sent };
  }

  async sendForLocation(tenantId: string, locationId: string) {
    const location = await Location.findOne({
      where: { id: locationId, tenantId },
    });
    if (!location || !location.eodEmailEnabled) return;

    const recipients = (location.eodEmailRecipients ?? []).filter(
      (e): e is string => !!e && e.trim().length > 0,
    );
    if (recipients.length === 0) return;

    const tenant = await Tenant.findByPk(tenantId);
    const today = new Date();
    const isoDate = today.toISOString().slice(0, 10);
    const shortDateLabel = today.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
    const sendTimeLabel = formatTimeLabel(location.eodEmailSendTime);

    // PENDING - "Store Manager: <name>" line. Needs whichever
    // model/join actually maps a User to a branch. Left null; the
    // email works fully without it.
    const managerName: string | null = null;

    const summary = await eodService.getEODSummary(
      { tenantId, role: "tenant_super_admin", locationIds: [] },
      { locationId, startDate: isoDate, compareToPrevious: true },
    );

    const pdfBuffer = await buildEODPdfBuffer({
      tenantName: tenant?.name || "GameOn India",
      tenantLogoUrl: tenant?.logoUrl || null,
      tenantColor: tenant?.primaryColor || "#3E63FF",
      dateRangeLabel: isoDate,
      branchLabel: location.name,
      data: summary,
    });

    // NEW - reads the mutually-exclusive saleModes block from
    // eod.service.ts (cash/upi/card are IN-STORE only, app is its
    // own bucket) - no double-counting between App and UPI.
    const sm = (summary.financial as any).saleModes ?? {};
    const cash = sm.cash?.amount ?? 0;
    const upi = sm.upi?.amount ?? 0;
    const card = sm.card?.amount ?? 0;
    const app = sm.app?.amount ?? 0;
    const modeMax = Math.max(cash, upi, card, app, 1);

    const reversalTotal = summary.financial.moneySaleReversedTotal ?? 0;

    await emailService.sendEODReportEmail(recipients, {
      tenantName: tenant?.name || "GameOn India",
      tenantLogoUrl: tenant?.logoUrl || null,
      primaryColor: tenant?.primaryColor,
      dateLabel: isoDate,
      branchLabel: location.name,
      managerName,
      subjectDateLabel: shortDateLabel,
      sendTimeLabel,
      // The number this email leads with is the NET figure (gross
      // minus any reversed sale today) - never labelled "Net" in the
      // UI itself, just "Total Sale".
      totalSaleAmount: Number(
        summary.financial.netTotalCollection,
      ).toLocaleString("en-IN"),
      cashAmount: cash > 0 ? cash.toLocaleString("en-IN") : null,
      upiAmount: upi > 0 ? upi.toLocaleString("en-IN") : null,
      cardAmount: card > 0 ? card.toLocaleString("en-IN") : null,
      appAmount: app > 0 ? app.toLocaleString("en-IN") : null,
      cashPct: Math.round((cash / modeMax) * 100),
      upiPct: Math.round((upi / modeMax) * 100),
      cardPct: Math.round((card / modeMax) * 100),
      appPct: Math.round((app / modeMax) * 100),
      hasReversal: reversalTotal > 0,
      reversalAmount:
        reversalTotal > 0 ? reversalTotal.toLocaleString("en-IN") : undefined,
      reversalCount: summary.financial.moneySaleReversedCount,
      branchAddress: location.address,
      branchPhone: location.phone,
      supportEmail: tenant?.supportEmail,
      website: "https://www.gameonplay.in",
      pdfBuffer,
      pdfFileName: `daily-sale-report-${location.name.replace(/\s+/g, "-")}-${isoDate}.pdf`,
    });

    await location.update({
      eodEmailLastSentDate: isoDate,
    } as any);
  }
}

export default new EodEmailService();

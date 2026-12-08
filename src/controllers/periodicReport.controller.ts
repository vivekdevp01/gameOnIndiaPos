import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { Op } from "sequelize";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import PeriodicReportSetting from "../db/models/periodicReportSetting";
import PeriodicReportLog from "../db/models/periodicReportLog";
import periodicReportService, {
  REPORT_KINDS,
  ReportKind,
  isEmail,
  istTodayStr,
  lastCompletedPeriod,
  scopeKeyOf,
} from "../services/periodicReport.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

const MAX_RECIPIENTS = 10;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

async function assertInternal(tenantId: string) {
  const tenant = await Tenant.findByPk(tenantId);
  if (!tenant?.isInternal) {
    throw new ForbiddenError(
      "Automatic sale reports are available for internal branches only",
    );
  }
}

/** "all" -> null (combined, Super Admin only) | a branch id the caller may use */
async function resolveScope(req: Request, scopeParam: string) {
  const tenantId = req.user!.tenantId!;
  const isSuper = req.user!.role === "tenant_super_admin";
  if (scopeParam === "all") {
    if (!isSuper) {
      throw new ForbiddenError(
        "Only the Super Admin can set the all-branches report",
      );
    }
    return { tenantId, locationId: null as string | null };
  }
  const loc = await Location.findOne({ where: { id: scopeParam, tenantId } });
  if (!loc) throw new NotFoundError("Branch not found");
  if (!isSuper && !req.user!.locationIds.includes(loc.id)) {
    throw new ForbiddenError("You don't have access to that branch");
  }
  return { tenantId, locationId: loc.id as string | null };
}

const view = (
  row: PeriodicReportSetting | null,
  locationId: string | null,
  name: string,
) => ({
  locationId,
  scope: locationId ?? "all",
  name,
  emailEnabled: row?.emailEnabled ?? false,
  emailRecipients: row?.emailRecipients ?? [],
  monthlyEnabled: row?.monthlyEnabled ?? false,
  quarterlyEnabled: row?.quarterlyEnabled ?? false,
  yearlyEnabled: row?.yearlyEnabled ?? false,
  sendTime: row?.sendTime ?? "09:00",
  configured: !!row,
});

export async function getPeriodicSettingsHandler(req: Request, res: Response) {
  const tenantId = req.user!.tenantId!;
  await assertInternal(tenantId);
  const isSuper = req.user!.role === "tenant_super_admin";
  const locations = await Location.findAll({
    where: {
      tenantId,
      ...(isSuper ? {} : { id: { [Op.in]: req.user!.locationIds } }),
    },
    order: [["name", "ASC"]],
  });
  const rows = await PeriodicReportSetting.findAll({ where: { tenantId } });
  const byScope = new Map(rows.map((r) => [r.scopeKey, r]));
  const scopes = [
    ...(isSuper
      ? [view(byScope.get("ALL") ?? null, null, "All Branches")]
      : []),
    ...locations.map((l) => view(byScope.get(l.id) ?? null, l.id, l.name)),
  ];
  const today = istTodayStr();
  res.status(StatusCodes.OK).json({
    message: "Periodic report settings retrieved",
    data: {
      scopes,
      next: REPORT_KINDS.map((k) => {
        const p = lastCompletedPeriod(k, today);
        return { kind: k, label: p.label, start: p.start, end: p.end };
      }),
    },
    success: true,
  });
}

export async function updatePeriodicSettingsHandler(
  req: Request,
  res: Response,
) {
  const { tenantId, locationId } = await resolveScope(req, req.params.scope);
  await assertInternal(tenantId);
  const b = req.body ?? {};
  const scopeKey = scopeKeyOf(locationId);
  let row = await PeriodicReportSetting.findOne({
    where: { tenantId, scopeKey },
  });

  const patch: Partial<PeriodicReportSetting> = {};
  if (b.emailRecipients !== undefined) {
    if (!Array.isArray(b.emailRecipients)) {
      throw new BadRequestError("emailRecipients must be an array of emails");
    }
    if (b.emailRecipients.length > MAX_RECIPIENTS) {
      throw new BadRequestError(
        `No more than ${MAX_RECIPIENTS} email recipients`,
      );
    }
    for (const e of b.emailRecipients) {
      if (typeof e !== "string" || !isEmail(e)) {
        throw new BadRequestError(`"${e}" isn't a valid email address`);
      }
    }
    patch.emailRecipients = b.emailRecipients.map((e: string) => e.trim());
  }
  for (const k of [
    "emailEnabled",
    "monthlyEnabled",
    "quarterlyEnabled",
    "yearlyEnabled",
  ] as const) {
    if (b[k] !== undefined) (patch as any)[k] = !!b[k];
  }
  if (b.sendTime !== undefined) {
    if (typeof b.sendTime !== "string" || !TIME_REGEX.test(b.sendTime)) {
      throw new BadRequestError('sendTime must be "HH:MM" (24-hour)');
    }
    patch.sendTime = b.sendTime;
  }

  const anyKind = (r: Partial<PeriodicReportSetting> | null) =>
    !!(r?.monthlyEnabled || r?.quarterlyEnabled || r?.yearlyEnabled);
  const today = istTodayStr();
  if (!row) {
    row = await PeriodicReportSetting.create({
      tenantId,
      locationId,
      scopeKey,
      activeSince: today,
      ...patch,
    } as any);
  } else {
    const wasOn = anyKind(row);
    await row.update(patch as any);
    // switched on again after being off: start counting from today, so an old
    // period is never blasted out the moment someone flips the switch.
    if (!wasOn && anyKind(row)) await row.update({ activeSince: today } as any);
    // changing the send time re-arms nothing historical either
  }
  const name = locationId
    ? ((await Location.findByPk(locationId))?.name ?? "Branch")
    : "All Branches";
  res.status(StatusCodes.OK).json({
    message: "Automatic report settings saved",
    data: view(row, locationId, name),
    success: true,
  });
}

export async function sendTestPeriodicHandler(req: Request, res: Response) {
  const { tenantId, locationId } = await resolveScope(req, req.params.scope);
  await assertInternal(tenantId);
  const kind = (req.body?.kind ?? "monthly") as ReportKind;
  if (!REPORT_KINDS.includes(kind)) {
    throw new BadRequestError("kind must be monthly, quarterly or yearly");
  }
  const row = await PeriodicReportSetting.findOne({
    where: { tenantId, scopeKey: scopeKeyOf(locationId) },
  });
  if (!row) {
    throw new BadRequestError("Save the recipients first, then send a test");
  }
  const hasEmail = (row.emailRecipients ?? []).length > 0;
  if (!hasEmail) {
    throw new BadRequestError(
      "Add and save at least one email address before testing",
    );
  }
  const period = lastCompletedPeriod(kind, istTodayStr());
  try {
    await periodicReportService.sendForSetting(row, period, "test");
  } catch (err: any) {
    throw new BadRequestError(err?.message || "Test report failed");
  }
  res.status(StatusCodes.OK).json({
    message: `Test ${kind} report sent (${period.label})`,
    data: { period: period.label },
    success: true,
  });
}

export async function getPeriodicLogHandler(req: Request, res: Response) {
  const tenantId = req.user!.tenantId!;
  await assertInternal(tenantId);
  const isSuper = req.user!.role === "tenant_super_admin";
  const where: any = { tenantId };
  if (!isSuper) where.locationId = { [Op.in]: req.user!.locationIds };
  const rows = await PeriodicReportLog.findAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: Math.min(Number(req.query.limit) || 30, 100),
  });
  const locs = await Location.findAll({
    where: { tenantId },
    attributes: ["id", "name"],
  });
  const nameOf = new Map(locs.map((l) => [l.id, l.name]));
  res.status(StatusCodes.OK).json({
    message: "Periodic report log retrieved",
    data: rows.map((r) => ({
      id: r.id,
      scope: r.locationId
        ? (nameOf.get(r.locationId) ?? "Branch")
        : "All Branches",
      kind: r.kind,
      periodStart: r.periodStart,
      periodEnd: r.periodEnd,
      channel: r.channel,
      status: r.status,
      triggerType: r.triggerType,
      recipientsCount: r.recipientsCount,
      error: r.error,
      createdAt: r.createdAt,
    })),
    success: true,
  });
}

// import { Request, Response } from "express";
// import { StatusCodes } from "http-status-codes";
// import Location from "../db/models/location";
// import Tenant from "../db/models/tenant";
// import {
//   BadRequestError,
//   ForbiddenError,
//   NotFoundError,
// } from "../utils/errors/app.error";

// const MAX_RECIPIENTS = 10;
// const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// // NEW - strict 24-hour "HH:MM" validation for the per-branch send
// // time (e.g. "22:00", "09:30" - not "9:30" or "10:00 PM").
// const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

// export async function getEodEmailSettingsHandler(req: Request, res: Response) {
//   const { locationId } = req.params;
//   const tenantId = req.user!.tenantId!;

//   const tenant = await Tenant.findByPk(tenantId);
//   if (!tenant?.isInternal) {
//     throw new ForbiddenError(
//       "Daily Sale Report email is available for internal branches only",
//     );
//   }

//   const location = await Location.findOne({
//     where: { id: locationId, tenantId },
//   });
//   if (!location) throw new NotFoundError("Branch not found");

//   res.status(StatusCodes.OK).json({
//     message: "EOD email settings retrieved",
//     data: {
//       eodEmailEnabled: location.eodEmailEnabled,
//       eodEmailRecipients: location.eodEmailRecipients ?? [],
//       eodEmailSendTime: location.eodEmailSendTime,
//     },
//     success: true,
//   });
// }

// export async function updateEodEmailSettingsHandler(
//   req: Request,
//   res: Response,
// ) {
//   const { locationId } = req.params;
//   const tenantId = req.user!.tenantId!;
//   const { eodEmailEnabled, eodEmailRecipients, eodEmailSendTime } =
//     req.body as {
//       eodEmailEnabled?: boolean;
//       eodEmailRecipients?: string[];
//       eodEmailSendTime?: string;
//     };

//   const tenant = await Tenant.findByPk(tenantId);
//   if (!tenant?.isInternal) {
//     throw new ForbiddenError(
//       "Daily Sale Report email is available for internal branches only",
//     );
//   }

//   const location = await Location.findOne({
//     where: { id: locationId, tenantId },
//   });
//   if (!location) throw new NotFoundError("Branch not found");

//   let recipients = location.eodEmailRecipients ?? [];
//   if (eodEmailRecipients !== undefined) {
//     if (!Array.isArray(eodEmailRecipients)) {
//       throw new BadRequestError(
//         "eodEmailRecipients must be an array of emails",
//       );
//     }
//     if (eodEmailRecipients.length > MAX_RECIPIENTS) {
//       throw new BadRequestError(
//         `No more than ${MAX_RECIPIENTS} recipients at once`,
//       );
//     }
//     for (const e of eodEmailRecipients) {
//       if (typeof e !== "string" || !EMAIL_REGEX.test(e.trim())) {
//         throw new BadRequestError(`"${e}" isn't a valid email address`);
//       }
//     }
//     recipients = eodEmailRecipients.map((e) => e.trim());
//   }

//   let sendTime = location.eodEmailSendTime;
//   if (eodEmailSendTime !== undefined) {
//     if (!TIME_REGEX.test(eodEmailSendTime)) {
//       throw new BadRequestError(
//         'eodEmailSendTime must be in 24-hour "HH:MM" format, e.g. "22:00"',
//       );
//     }
//     sendTime = eodEmailSendTime;
//   }

//   const willBeEnabled = eodEmailEnabled ?? location.eodEmailEnabled;
//   if (willBeEnabled && recipients.length === 0) {
//     throw new BadRequestError(
//       "Add at least one recipient email before enabling this",
//     );
//   }

//   await location.update({
//     eodEmailEnabled: willBeEnabled,
//     eodEmailRecipients: recipients,
//     eodEmailSendTime: sendTime,
//   } as any);

//   res.status(StatusCodes.OK).json({
//     message: "EOD email settings updated",
//     data: {
//       eodEmailEnabled: location.eodEmailEnabled,
//       eodEmailRecipients: location.eodEmailRecipients ?? [],
//       eodEmailSendTime: location.eodEmailSendTime,
//     },
//     success: true,
//   });
// }

import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import Location from "../db/models/location";
import Tenant from "../db/models/tenant";
import eodEmailService from "../services/eodEmail.service";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors/app.error";

const MAX_RECIPIENTS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Strict 24-hour "HH:MM" validation for the per-branch send time
// (e.g. "22:00", "09:30" - not "9:30" or "10:00 PM").
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export async function getEodEmailSettingsHandler(req: Request, res: Response) {
  const { locationId } = req.params;
  const tenantId = req.user!.tenantId!;

  const tenant = await Tenant.findByPk(tenantId);
  if (!tenant?.isInternal) {
    throw new ForbiddenError(
      "Daily Sale Report email is available for internal branches only",
    );
  }

  const location = await Location.findOne({
    where: { id: locationId, tenantId },
  });
  if (!location) throw new NotFoundError("Branch not found");

  res.status(StatusCodes.OK).json({
    message: "EOD email settings retrieved",
    data: {
      eodEmailEnabled: location.eodEmailEnabled,
      eodEmailRecipients: location.eodEmailRecipients ?? [],
      eodEmailSendTime: location.eodEmailSendTime,
    },
    success: true,
  });
}

export async function updateEodEmailSettingsHandler(
  req: Request,
  res: Response,
) {
  const { locationId } = req.params;
  const tenantId = req.user!.tenantId!;
  const { eodEmailEnabled, eodEmailRecipients, eodEmailSendTime } =
    req.body as {
      eodEmailEnabled?: boolean;
      eodEmailRecipients?: string[];
      eodEmailSendTime?: string;
    };

  const tenant = await Tenant.findByPk(tenantId);
  if (!tenant?.isInternal) {
    throw new ForbiddenError(
      "Daily Sale Report email is available for internal branches only",
    );
  }

  const location = await Location.findOne({
    where: { id: locationId, tenantId },
  });
  if (!location) throw new NotFoundError("Branch not found");

  let recipients = location.eodEmailRecipients ?? [];
  if (eodEmailRecipients !== undefined) {
    if (!Array.isArray(eodEmailRecipients)) {
      throw new BadRequestError(
        "eodEmailRecipients must be an array of emails",
      );
    }
    if (eodEmailRecipients.length > MAX_RECIPIENTS) {
      throw new BadRequestError(
        `No more than ${MAX_RECIPIENTS} recipients at once`,
      );
    }
    for (const e of eodEmailRecipients) {
      if (typeof e !== "string" || !EMAIL_REGEX.test(e.trim())) {
        throw new BadRequestError(`"${e}" isn't a valid email address`);
      }
    }
    recipients = eodEmailRecipients.map((e) => e.trim());
  }

  let sendTime = location.eodEmailSendTime;
  // NEW - the actual fix for "I changed the time but didn't get an
  // email today". A location that already sent today gets skipped by
  // the daily dedupe (eod_email_last_sent_date) regardless of what
  // time is set - correct in production, but blocks legitimate
  // re-testing on the same day. Changing the time is a clear signal
  // the user wants a fresh send at the new time, so this resets the
  // dedupe flag whenever the time itself actually changes.
  let resetLastSent = false;
  if (eodEmailSendTime !== undefined) {
    if (!TIME_REGEX.test(eodEmailSendTime)) {
      throw new BadRequestError(
        'eodEmailSendTime must be in 24-hour "HH:MM" format, e.g. "22:00"',
      );
    }
    if (eodEmailSendTime !== location.eodEmailSendTime) {
      resetLastSent = true;
    }
    sendTime = eodEmailSendTime;
  }

  const willBeEnabled = eodEmailEnabled ?? location.eodEmailEnabled;
  if (willBeEnabled && recipients.length === 0) {
    throw new BadRequestError(
      "Add at least one recipient email before enabling this",
    );
  }

  await location.update({
    eodEmailEnabled: willBeEnabled,
    eodEmailRecipients: recipients,
    eodEmailSendTime: sendTime,
    ...(resetLastSent ? { eodEmailLastSentDate: null } : {}),
  } as any);

  res.status(StatusCodes.OK).json({
    message: "EOD email settings updated",
    data: {
      eodEmailEnabled: location.eodEmailEnabled,
      eodEmailRecipients: location.eodEmailRecipients ?? [],
      eodEmailSendTime: location.eodEmailSendTime,
    },
    success: true,
  });
}

// NEW - sends right now, bypassing both the time-match AND the daily
// dedupe check entirely - purely for testing. Note: sendForLocation
// itself still sets eodEmailLastSentDate to today at the end (see
// eodEmail.service.ts), so using this on a day the location is ALSO
// scheduled to send automatically will cause that scheduled send to
// be skipped as "already sent today" - acceptable for manual testing,
// worth knowing about.
export async function sendTestEodEmailHandler(req: Request, res: Response) {
  const { locationId } = req.params;
  const tenantId = req.user!.tenantId!;

  const tenant = await Tenant.findByPk(tenantId);
  if (!tenant?.isInternal) {
    throw new ForbiddenError(
      "Daily Sale Report email is available for internal branches only",
    );
  }

  const location = await Location.findOne({
    where: { id: locationId, tenantId },
  });
  if (!location) throw new NotFoundError("Branch not found");
  if (!location.eodEmailRecipients?.length) {
    throw new BadRequestError(
      "Add at least one recipient before sending a test",
    );
  }

  await eodEmailService.sendForLocation(tenantId, locationId);

  res.status(StatusCodes.OK).json({
    message: "Test email sent",
    success: true,
  });
}
// import { z } from "zod";
// import { ATTENDANCE_STATUSES } from "./employee.dto";

// const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
// const time = z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, "Use HH:mm");

// const featuresSchema = z
//   .object({
//     weekOff: z.boolean(),
//     holidays: z.boolean(),
//     leaves: z.boolean(),
//     inOutTime: z.boolean(),
//     shifts: z.boolean(),
//     hoursOvertime: z.boolean(),
//     remarks: z.boolean(),
//   })
//   .partial();

// export const saveAttendanceSettingsSchema = z.object({
//   // omit / null = company default (super admin only)
//   locationId: z.string().uuid().nullable().optional(),
//   features: featuresSchema.optional(),
//   autoWeekOff: z.boolean().optional(),
//   weekOffPaid: z.boolean().optional(),
//   holidayPaid: z.boolean().optional(),
//   autoOvertime: z.boolean().optional(),
// });

// export const createShiftSchema = z.object({
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(60),
//   startTime: time,
//   endTime: time,
//   graceMinutes: z.number().int().min(0).max(180).optional(),
// });

// export const updateShiftSchema = z.object({
//   name: z.string().min(1).max(60).optional(),
//   startTime: time.optional(),
//   endTime: time.optional(),
//   graceMinutes: z.number().int().min(0).max(180).optional(),
// });

// export const createHolidaySchema = z.object({
//   locationId: z.string().uuid().optional(),
//   applyToAll: z.boolean().optional(),
//   date,
//   name: z.string().min(1).max(100),
// });

// export const bulkMarkSchema = z.object({
//   locationId: z.string().uuid(),
//   date,
//   status: z.enum(ATTENDANCE_STATUSES),
//   employeeIds: z.array(z.string().uuid()).max(500).optional(),
// });

// export const createDeviceSchema = z.object({
//   locationId: z.string().uuid(),
//   name: z.string().min(1).max(80),
//   serialNo: z.string().max(80).optional(),
// });

// export const deviceStatusSchema = z.object({
//   status: z.enum(["active", "disabled"]),
// });

// export const devicePunchesSchema = z.object({
//   punches: z
//     .array(
//       z.object({
//         userId: z.union([z.string(), z.number()]).transform(String),
//         date,
//         time,
//       }),
//     )
//     .min(1)
//     .max(2000),
// });

import { z } from "zod";
import { ATTENDANCE_STATUSES } from "./employee.dto";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const time = z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, "Use HH:mm");

const featuresSchema = z
  .object({
    weekOff: z.boolean(),
    holidays: z.boolean(),
    leaves: z.boolean(),
    inOutTime: z.boolean(),
    shifts: z.boolean(),
    hoursOvertime: z.boolean(),
    remarks: z.boolean(),
  })
  .partial();

export const saveAttendanceSettingsSchema = z.object({
  // omit / null = company default (super admin only)
  locationId: z.string().uuid().nullable().optional(),
  features: featuresSchema.optional(),
  autoWeekOff: z.boolean().optional(),
  weekOffPaid: z.boolean().optional(),
  holidayPaid: z.boolean().optional(),
  autoOvertime: z.boolean().optional(),
});

export const createShiftSchema = z.object({
  locationId: z.string().uuid(),
  name: z.string().min(1).max(60),
  startTime: time,
  endTime: time,
  graceMinutes: z.number().int().min(0).max(180).optional(),
});

export const updateShiftSchema = z.object({
  name: z.string().min(1).max(60).optional(),
  startTime: time.optional(),
  endTime: time.optional(),
  graceMinutes: z.number().int().min(0).max(180).optional(),
});

export const createHolidaySchema = z.object({
  locationId: z.string().uuid().optional(),
  applyToAll: z.boolean().optional(),
  date,
  name: z.string().min(1).max(100),
});

export const bulkMarkSchema = z.object({
  locationId: z.string().uuid(),
  date,
  status: z.enum(ATTENDANCE_STATUSES),
  employeeIds: z.array(z.string().uuid()).max(500).optional(),
});

export const clearDaySchema = z.object({
  employeeId: z.string().uuid(),
  date,
  reason: z.string().max(300).optional(),
});

export const createDeviceSchema = z.object({
  locationId: z.string().uuid(),
  name: z.string().min(1).max(80),
  serialNo: z.string().max(80).optional(),
});

export const deviceStatusSchema = z.object({
  status: z.enum(["active", "disabled"]),
});

export const devicePunchesSchema = z.object({
  punches: z
    .array(
      z.object({
        userId: z.union([z.string(), z.number()]).transform(String),
        date,
        time,
      }),
    )
    .min(1)
    .max(2000),
});

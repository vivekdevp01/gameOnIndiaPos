// // import { z } from "zod";

// // // tenantId is deliberately NOT a field in this schema. It must always
// // // come from the authenticated request context (req.user.tenantId),
// // // never from the request body - otherwise any client could pass a
// // // different tenantId and write into another company's data.

// // export const createLocationSchema = z.object({
// //   name: z
// //     .string({ message: "Location name must be a string" })
// //     .min(2, { message: "Location name must be at least 2 characters" })
// //     .max(150, { message: "Location name must be at most 150 characters" }),

// //   city: z
// //     .string({ message: "City must be a string" })
// //     .min(2, { message: "City must be at least 2 characters" })
// //     .max(100, { message: "City must be at most 100 characters" }),

// //   address: z
// //     .string({ message: "Address must be a string" })
// //     .max(255, { message: "Address must be at most 255 characters" })
// //     .optional(),

// //   status: z
// //     .enum(["active", "inactive"], {
// //       message: "Status must be either active or inactive",
// //     })
// //     .optional(),

// //   // NEW - the customer-facing marketing fields added to the Location
// //   // model in this round. Added HERE (not as a separate schema) so
// //   // updateLocationSchema below inherits them automatically via
// //   // .partial() - without this, the validator was silently stripping
// //   // every one of these fields from any PATCH /locations/:id request
// //   // before it ever reached the database, even though the model,
// //   // service, controller, and route all already supported them.
// //   imageUrl: z
// //     .string({ message: "imageUrl must be a string" })
// //     .url({ message: "imageUrl must be a valid URL" })
// //     .max(500, { message: "imageUrl must be at most 500 characters" })
// //     .optional(),

// //   latitude: z
// //     .number({ message: "latitude must be a number" })
// //     .min(-90, { message: "latitude must be between -90 and 90" })
// //     .max(90, { message: "latitude must be between -90 and 90" })
// //     .optional(),

// //   longitude: z
// //     .number({ message: "longitude must be a number" })
// //     .min(-180, { message: "longitude must be between -180 and 180" })
// //     .max(180, { message: "longitude must be between -180 and 180" })
// //     .optional(),

// //   marketingStatus: z
// //     .enum(["open", "coming_soon"], {
// //       message: "marketingStatus must be 'open' or 'coming_soon'",
// //     })
// //     .optional(),

// //   openingDate: z
// //     .string({ message: "openingDate must be a string in YYYY-MM-DD format" })
// //     .optional(),

// //   // NEW - daily operating hours, "HH:MM" 24-hour format only.
// //   // Genuinely separate from marketingStatus/openingDate above -
// //   // those are a one-time "has this branch launched yet" flag, these
// //   // are the recurring daily timings the customer app needs to show a
// //   // real-time "Open Now" / "Closed Now" badge instead of always
// //   // saying open.
// //   openingTime: z
// //     .string()
// //     .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
// //       message: "openingTime must be in HH:MM 24-hour format, e.g. 11:00",
// //     })
// //     .optional(),

// //   closingTime: z
// //     .string()
// //     .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
// //       message: "closingTime must be in HH:MM 24-hour format, e.g. 22:00",
// //     })
// //     .optional(),
// // });

// // export const updateVipThresholdSchema = z.object({
// //   vipThreshold: z
// //     .number({ message: "vipThreshold must be a number" })
// //     .positive({ message: "vipThreshold must be greater than 0" }),
// // });

// // export type UpdateVipThresholdDTO = z.infer<typeof updateVipThresholdSchema>;

// // export type CreateLocationDTO = z.infer<typeof createLocationSchema>;

// // export const updateLocationSchema = createLocationSchema.partial();

// // export type UpdateLocationDTO = z.infer<typeof updateLocationSchema>;

// // // NEW - superadmin toggle: show / hide a branch (or a package) in the customer app.
// // export const setCustomerVisibilitySchema = z.object({
// //   showInCustomerApp: z.boolean({
// //     message: "showInCustomerApp must be true or false",
// //   }),
// // });
// // export type SetCustomerVisibilityDTO = z.infer<
// //   typeof setCustomerVisibilitySchema
// // >;

// import { z } from "zod";

// // tenantId is deliberately NOT a field in this schema. It must always
// // come from the authenticated request context (req.user.tenantId),
// // never from the request body - otherwise any client could pass a
// // different tenantId and write into another company's data.

// export const createLocationSchema = z.object({
//   name: z
//     .string({ message: "Location name must be a string" })
//     .min(2, { message: "Location name must be at least 2 characters" })
//     .max(150, { message: "Location name must be at most 150 characters" }),

//   city: z
//     .string({ message: "City must be a string" })
//     .min(2, { message: "City must be at least 2 characters" })
//     .max(100, { message: "City must be at most 100 characters" }),

//   address: z
//     .string({ message: "Address must be a string" })
//     .max(255, { message: "Address must be at most 255 characters" })
//     .optional(),

//   status: z
//     .enum(["active", "inactive"], {
//       message: "Status must be either active or inactive",
//     })
//     .optional(),

//   // NEW - the customer-facing marketing fields added to the Location
//   // model in this round. Added HERE (not as a separate schema) so
//   // updateLocationSchema below inherits them automatically via
//   // .partial() - without this, the validator was silently stripping
//   // every one of these fields from any PATCH /locations/:id request
//   // before it ever reached the database, even though the model,
//   // service, controller, and route all already supported them.
//   imageUrl: z
//     .string({ message: "imageUrl must be a string" })
//     .url({ message: "imageUrl must be a valid URL" })
//     .max(500, { message: "imageUrl must be at most 500 characters" })
//     .optional(),

//   latitude: z
//     .number({ message: "latitude must be a number" })
//     .min(-90, { message: "latitude must be between -90 and 90" })
//     .max(90, { message: "latitude must be between -90 and 90" })
//     .optional(),

//   longitude: z
//     .number({ message: "longitude must be a number" })
//     .min(-180, { message: "longitude must be between -180 and 180" })
//     .max(180, { message: "longitude must be between -180 and 180" })
//     .optional(),

//   marketingStatus: z
//     .enum(["open", "coming_soon"], {
//       message: "marketingStatus must be 'open' or 'coming_soon'",
//     })
//     .optional(),

//   openingDate: z
//     .string({ message: "openingDate must be a string in YYYY-MM-DD format" })
//     .optional(),

//   // NEW - daily operating hours, "HH:MM" 24-hour format only.
//   // Genuinely separate from marketingStatus/openingDate above -
//   // those are a one-time "has this branch launched yet" flag, these
//   // are the recurring daily timings the customer app needs to show a
//   // real-time "Open Now" / "Closed Now" badge instead of always
//   // saying open.
//   openingTime: z
//     .string()
//     .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
//       message: "openingTime must be in HH:MM 24-hour format, e.g. 11:00",
//     })
//     .optional(),

//   closingTime: z
//     .string()
//     .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
//       message: "closingTime must be in HH:MM 24-hour format, e.g. 22:00",
//     })
//     .optional(),
// });

// export const updateVipThresholdSchema = z.object({
//   vipThreshold: z
//     .number({ message: "vipThreshold must be a number" })
//     .positive({ message: "vipThreshold must be greater than 0" }),
// });

// export type UpdateVipThresholdDTO = z.infer<typeof updateVipThresholdSchema>;

// // Branch theme colour: a #RRGGBB hex, or null to go back to the
// // business-wide colour.
// export const updateThemeColorSchema = z.object({
//   themeColor: z
//     .string({ message: "themeColor must be a #RRGGBB colour or null" })
//     .regex(/^#[0-9a-fA-F]{6}$/, {
//       message: "themeColor must look like #3E63FF",
//     })
//     .nullable(),
// });

// export type UpdateThemeColorDTO = z.infer<typeof updateThemeColorSchema>;

// export type CreateLocationDTO = z.infer<typeof createLocationSchema>;

// export const updateLocationSchema = createLocationSchema.partial();

// export type UpdateLocationDTO = z.infer<typeof updateLocationSchema>;

// // NEW - superadmin toggle: show / hide a branch (or a package) in the customer app.
// export const setCustomerVisibilitySchema = z.object({
//   showInCustomerApp: z.boolean({
//     message: "showInCustomerApp must be true or false",
//   }),
// });
// export type SetCustomerVisibilityDTO = z.infer<
//   typeof setCustomerVisibilitySchema
// >;

// import { z } from "zod";

// // tenantId is deliberately NOT a field in this schema. It must always
// // come from the authenticated request context (req.user.tenantId),
// // never from the request body - otherwise any client could pass a
// // different tenantId and write into another company's data.

// export const createLocationSchema = z.object({
//   name: z
//     .string({ message: "Location name must be a string" })
//     .min(2, { message: "Location name must be at least 2 characters" })
//     .max(150, { message: "Location name must be at most 150 characters" }),

//   city: z
//     .string({ message: "City must be a string" })
//     .min(2, { message: "City must be at least 2 characters" })
//     .max(100, { message: "City must be at most 100 characters" }),

//   address: z
//     .string({ message: "Address must be a string" })
//     .max(255, { message: "Address must be at most 255 characters" })
//     .optional(),

//   status: z
//     .enum(["active", "inactive"], {
//       message: "Status must be either active or inactive",
//     })
//     .optional(),

//   // NEW - the customer-facing marketing fields added to the Location
//   // model in this round. Added HERE (not as a separate schema) so
//   // updateLocationSchema below inherits them automatically via
//   // .partial() - without this, the validator was silently stripping
//   // every one of these fields from any PATCH /locations/:id request
//   // before it ever reached the database, even though the model,
//   // service, controller, and route all already supported them.
//   imageUrl: z
//     .string({ message: "imageUrl must be a string" })
//     .url({ message: "imageUrl must be a valid URL" })
//     .max(500, { message: "imageUrl must be at most 500 characters" })
//     .optional(),

//   latitude: z
//     .number({ message: "latitude must be a number" })
//     .min(-90, { message: "latitude must be between -90 and 90" })
//     .max(90, { message: "latitude must be between -90 and 90" })
//     .optional(),

//   longitude: z
//     .number({ message: "longitude must be a number" })
//     .min(-180, { message: "longitude must be between -180 and 180" })
//     .max(180, { message: "longitude must be between -180 and 180" })
//     .optional(),

//   marketingStatus: z
//     .enum(["open", "coming_soon"], {
//       message: "marketingStatus must be 'open' or 'coming_soon'",
//     })
//     .optional(),

//   openingDate: z
//     .string({ message: "openingDate must be a string in YYYY-MM-DD format" })
//     .optional(),

//   // NEW - daily operating hours, "HH:MM" 24-hour format only.
//   // Genuinely separate from marketingStatus/openingDate above -
//   // those are a one-time "has this branch launched yet" flag, these
//   // are the recurring daily timings the customer app needs to show a
//   // real-time "Open Now" / "Closed Now" badge instead of always
//   // saying open.
//   openingTime: z
//     .string()
//     .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
//       message: "openingTime must be in HH:MM 24-hour format, e.g. 11:00",
//     })
//     .optional(),

//   closingTime: z
//     .string()
//     .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
//       message: "closingTime must be in HH:MM 24-hour format, e.g. 22:00",
//     })
//     .optional(),
// });

// export const updateVipThresholdSchema = z.object({
//   vipThreshold: z
//     .number({ message: "vipThreshold must be a number" })
//     .positive({ message: "vipThreshold must be greater than 0" }),
// });

// export type UpdateVipThresholdDTO = z.infer<typeof updateVipThresholdSchema>;

// export type CreateLocationDTO = z.infer<typeof createLocationSchema>;

// export const updateLocationSchema = createLocationSchema.partial();

// export type UpdateLocationDTO = z.infer<typeof updateLocationSchema>;

// // NEW - superadmin toggle: show / hide a branch (or a package) in the customer app.
// export const setCustomerVisibilitySchema = z.object({
//   showInCustomerApp: z.boolean({
//     message: "showInCustomerApp must be true or false",
//   }),
// });
// export type SetCustomerVisibilityDTO = z.infer<
//   typeof setCustomerVisibilitySchema
// >;

import { z } from "zod";

// tenantId is deliberately NOT a field in this schema. It must always
// come from the authenticated request context (req.user.tenantId),
// never from the request body - otherwise any client could pass a
// different tenantId and write into another company's data.

export const createLocationSchema = z.object({
  name: z
    .string({ message: "Location name must be a string" })
    .min(2, { message: "Location name must be at least 2 characters" })
    .max(150, { message: "Location name must be at most 150 characters" }),

  city: z
    .string({ message: "City must be a string" })
    .min(2, { message: "City must be at least 2 characters" })
    .max(100, { message: "City must be at most 100 characters" }),

  address: z
    .string({ message: "Address must be a string" })
    .max(255, { message: "Address must be at most 255 characters" })
    .optional(),

  status: z
    .enum(["active", "inactive"], {
      message: "Status must be either active or inactive",
    })
    .optional(),

  // NEW - the customer-facing marketing fields added to the Location
  // model in this round. Added HERE (not as a separate schema) so
  // updateLocationSchema below inherits them automatically via
  // .partial() - without this, the validator was silently stripping
  // every one of these fields from any PATCH /locations/:id request
  // before it ever reached the database, even though the model,
  // service, controller, and route all already supported them.
  imageUrl: z
    .string({ message: "imageUrl must be a string" })
    .url({ message: "imageUrl must be a valid URL" })
    .max(500, { message: "imageUrl must be at most 500 characters" })
    .optional(),

  latitude: z
    .number({ message: "latitude must be a number" })
    .min(-90, { message: "latitude must be between -90 and 90" })
    .max(90, { message: "latitude must be between -90 and 90" })
    .optional(),

  longitude: z
    .number({ message: "longitude must be a number" })
    .min(-180, { message: "longitude must be between -180 and 180" })
    .max(180, { message: "longitude must be between -180 and 180" })
    .optional(),

  marketingStatus: z
    .enum(["open", "coming_soon"], {
      message: "marketingStatus must be 'open' or 'coming_soon'",
    })
    .optional(),

  openingDate: z
    .string({ message: "openingDate must be a string in YYYY-MM-DD format" })
    .optional(),

  // NEW - daily operating hours, "HH:MM" 24-hour format only.
  // Genuinely separate from marketingStatus/openingDate above -
  // those are a one-time "has this branch launched yet" flag, these
  // are the recurring daily timings the customer app needs to show a
  // real-time "Open Now" / "Closed Now" badge instead of always
  // saying open.
  openingTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
      message: "openingTime must be in HH:MM 24-hour format, e.g. 11:00",
    })
    .optional(),

  closingTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, {
      message: "closingTime must be in HH:MM 24-hour format, e.g. 22:00",
    })
    .optional(),
});

export const updateVipThresholdSchema = z.object({
  vipThreshold: z
    .number({ message: "vipThreshold must be a number" })
    .positive({ message: "vipThreshold must be greater than 0" }),
});

export type UpdateVipThresholdDTO = z.infer<typeof updateVipThresholdSchema>;

// Branch theme colour: a #RRGGBB hex, or null to go back to the
// business-wide colour.
export const updateThemeColorSchema = z.object({
  themeColor: z
    .string({ message: "themeColor must be a #RRGGBB colour or null" })
    .regex(/^#[0-9a-fA-F]{6}$/, {
      message: "themeColor must look like #3E63FF",
    })
    .nullable(),
});

export type UpdateThemeColorDTO = z.infer<typeof updateThemeColorSchema>;

export type CreateLocationDTO = z.infer<typeof createLocationSchema>;

export const updateLocationSchema = createLocationSchema.partial();

export type UpdateLocationDTO = z.infer<typeof updateLocationSchema>;

// NEW - superadmin toggle: show / hide a branch (or a package) in the customer app.
export const setCustomerVisibilitySchema = z.object({
  showInCustomerApp: z.boolean({
    message: "showInCustomerApp must be true or false",
  }),
});
export type SetCustomerVisibilityDTO = z.infer<
  typeof setCustomerVisibilitySchema
>;

// NEW - superadmin toggle: make a branch's customers private to that branch.
export const setCustomersPrivateSchema = z.object({
  customersPrivate: z.boolean({
    message: "customersPrivate must be true or false",
  }),
});
export type SetCustomersPrivateDTO = z.infer<typeof setCustomersPrivateSchema>;

// // // import { z } from "zod";

// // // export const createExpenseSchema = z.object({
// // //   locationId: z
// // //     .string({ message: "locationId must be a string" })
// // //     .uuid({ message: "locationId must be a valid UUID" }),
// // //   category: z.enum([
// // //     "rent",
// // //     "utilities",
// // //     "salaries",
// // //     "maintenance",
// // //     "inventory",
// // //     "marketing",
// // //     "other",
// // //   ]),
// // //   amount: z
// // //     .number({ message: "amount must be a number" })
// // //     .positive({ message: "amount must be greater than 0" }),
// // //   description: z.string().optional(),
// // //   expenseDate: z.string({
// // //     message: "expenseDate must be a string in YYYY-MM-DD format",
// // //   }),
// // //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// // //   receiptUrl: z.string().optional(),
// // // });

// // // export type CreateExpenseDTO = z.infer<typeof createExpenseSchema>;

// // // // remarks is REQUIRED on every edit - this is the whole point of the
// // // // audit trail. Without a reason, an edit can't be told apart from a
// // // // mistake or something worth investigating later.
// // // export const updateExpenseSchema = z
// // //   .object({
// // //     category: z
// // //       .enum([
// // //         "rent",
// // //         "utilities",
// // //         "salaries",
// // //         "maintenance",
// // //         "inventory",
// // //         "marketing",
// // //         "other",
// // //       ])
// // //       .optional(),
// // //     amount: z.number().positive().optional(),
// // //     description: z.string().optional(),
// // //     expenseDate: z.string().optional(),
// // //     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// // //     receiptUrl: z.string().optional(),
// // //     remarks: z
// // //       .string({ message: "remarks is required when editing an expense" })
// // //       .min(3, {
// // //         message: "remarks must explain why this expense is being edited",
// // //       }),
// // //   })
// // //   .refine(
// // //     (data) =>
// // //       Object.keys(data).some(
// // //         (key) =>
// // //           key !== "remarks" && data[key as keyof typeof data] !== undefined,
// // //       ),
// // //     { message: "At least one field besides remarks must be changed" },
// // //   );

// // // export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

// // import { z } from "zod";

// // export const createExpenseSchema = z.object({
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   category: z.enum([
// //     "rent",
// //     "utilities",
// //     "salaries",
// //     "maintenance",
// //     "inventory",
// //     "marketing",
// //     "other",
// //   ]),
// //   amount: z
// //     .number({ message: "amount must be a number" })
// //     .positive({ message: "amount must be greater than 0" }),
// //   description: z.string().optional(),
// //   expenseDate: z.string({
// //     message: "expenseDate must be a string in YYYY-MM-DD format",
// //   }),
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   receiptUrl: z.string().optional(),
// //   // NEW - which cash bucket this expense should genuinely be deducted
// //   // from. Only meaningful when paymentMode is CASH - a CARD/UPI
// //   // expense never touches the drawer, so this is simply ignored in
// //   // that case. Defaults to "petty" in expense.service.ts if omitted.
// //   fundSource: z.enum(["main", "petty"]).optional(),
// // });

// // export type CreateExpenseDTO = z.infer<typeof createExpenseSchema>;

// // // remarks is REQUIRED on every edit - this is the whole point of the
// // // audit trail. Without a reason, an edit can't be told apart from a
// // // mistake or something worth investigating later.
// // export const updateExpenseSchema = z
// //   .object({
// //     category: z
// //       .enum([
// //         "rent",
// //         "utilities",
// //         "salaries",
// //         "maintenance",
// //         "inventory",
// //         "marketing",
// //         "other",
// //       ])
// //       .optional(),
// //     amount: z.number().positive().optional(),
// //     description: z.string().optional(),
// //     expenseDate: z.string().optional(),
// //     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //     receiptUrl: z.string().optional(),
// //     // NEW - same as above, editable independently of amount/category.
// //     fundSource: z.enum(["main", "petty"]).optional(),
// //     remarks: z
// //       .string({ message: "remarks is required when editing an expense" })
// //       .min(3, {
// //         message: "remarks must explain why this expense is being edited",
// //       }),
// //   })
// //   .refine(
// //     (data) =>
// //       Object.keys(data).some(
// //         (key) =>
// //           key !== "remarks" && data[key as keyof typeof data] !== undefined,
// //       ),
// //     { message: "At least one field besides remarks must be changed" },
// //   );

// // export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

// import { z } from "zod";

// export const createExpenseSchema = z
//   .object({
//     locationId: z
//       .string({ message: "locationId must be a string" })
//       .uuid({ message: "locationId must be a valid UUID" }),
//     category: z.enum([
//       "rent",
//       "utilities",
//       "salaries",
//       "maintenance",
//       "inventory",
//       "marketing",
//       "other",
//     ]),
//     // NEW - required when category is "other", genuinely ignored
//     // otherwise. Kept short (50 chars) so it reads well as a badge/
//     // pill in the UI, not a full sentence.
//     customCategoryLabel: z
//       .string()
//       .max(50, { message: "Keep this under 50 characters" })
//       .optional(),
//     amount: z
//       .number({ message: "amount must be a number" })
//       .positive({ message: "amount must be greater than 0" }),
//     description: z.string().optional(),
//     expenseDate: z.string({
//       message: "expenseDate must be a string in YYYY-MM-DD format",
//     }),
//     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//     receiptUrl: z.string().optional(),
//     fundSource: z.enum(["main", "petty"]).optional(),
//   })
//   .refine(
//     (data) =>
//       data.category !== "other" ||
//       (data.customCategoryLabel && data.customCategoryLabel.trim().length > 0),
//     {
//       message: "Enter what this expense was for when category is 'Other'",
//       path: ["customCategoryLabel"],
//     },
//   );

// export type CreateExpenseDTO = z.infer<typeof createExpenseSchema>;

// // remarks is REQUIRED on every edit - this is the whole point of the
// // audit trail. Without a reason, an edit can't be told apart from a
// // mistake or something worth investigating later.
// export const updateExpenseSchema = z
//   .object({
//     category: z
//       .enum([
//         "rent",
//         "utilities",
//         "salaries",
//         "maintenance",
//         "inventory",
//         "marketing",
//         "other",
//       ])
//       .optional(),
//     customCategoryLabel: z.string().max(50).optional(),
//     amount: z.number().positive().optional(),
//     description: z.string().optional(),
//     expenseDate: z.string().optional(),
//     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//     receiptUrl: z.string().optional(),
//     fundSource: z.enum(["main", "petty"]).optional(),
//     remarks: z
//       .string({ message: "remarks is required when editing an expense" })
//       .min(3, {
//         message: "remarks must explain why this expense is being edited",
//       }),
//   })
//   .refine(
//     (data) =>
//       Object.keys(data).some(
//         (key) =>
//           key !== "remarks" && data[key as keyof typeof data] !== undefined,
//       ),
//     { message: "At least one field besides remarks must be changed" },
//   )
//   .refine(
//     (data) =>
//       data.category !== "other" ||
//       (data.customCategoryLabel && data.customCategoryLabel.trim().length > 0),
//     {
//       message: "Enter what this expense was for when category is 'Other'",
//       path: ["customCategoryLabel"],
//     },
//   );

// export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

// // import { z } from "zod";

// // export const createExpenseSchema = z.object({
// //   locationId: z
// //     .string({ message: "locationId must be a string" })
// //     .uuid({ message: "locationId must be a valid UUID" }),
// //   category: z.enum([
// //     "rent",
// //     "utilities",
// //     "salaries",
// //     "maintenance",
// //     "inventory",
// //     "marketing",
// //     "other",
// //   ]),
// //   amount: z
// //     .number({ message: "amount must be a number" })
// //     .positive({ message: "amount must be greater than 0" }),
// //   description: z.string().optional(),
// //   expenseDate: z.string({
// //     message: "expenseDate must be a string in YYYY-MM-DD format",
// //   }),
// //   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //   receiptUrl: z.string().optional(),
// // });

// // export type CreateExpenseDTO = z.infer<typeof createExpenseSchema>;

// // // remarks is REQUIRED on every edit - this is the whole point of the
// // // audit trail. Without a reason, an edit can't be told apart from a
// // // mistake or something worth investigating later.
// // export const updateExpenseSchema = z
// //   .object({
// //     category: z
// //       .enum([
// //         "rent",
// //         "utilities",
// //         "salaries",
// //         "maintenance",
// //         "inventory",
// //         "marketing",
// //         "other",
// //       ])
// //       .optional(),
// //     amount: z.number().positive().optional(),
// //     description: z.string().optional(),
// //     expenseDate: z.string().optional(),
// //     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
// //     receiptUrl: z.string().optional(),
// //     remarks: z
// //       .string({ message: "remarks is required when editing an expense" })
// //       .min(3, {
// //         message: "remarks must explain why this expense is being edited",
// //       }),
// //   })
// //   .refine(
// //     (data) =>
// //       Object.keys(data).some(
// //         (key) =>
// //           key !== "remarks" && data[key as keyof typeof data] !== undefined,
// //       ),
// //     { message: "At least one field besides remarks must be changed" },
// //   );

// // export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

// import { z } from "zod";

// export const createExpenseSchema = z.object({
//   locationId: z
//     .string({ message: "locationId must be a string" })
//     .uuid({ message: "locationId must be a valid UUID" }),
//   category: z.enum([
//     "rent",
//     "utilities",
//     "salaries",
//     "maintenance",
//     "inventory",
//     "marketing",
//     "other",
//   ]),
//   amount: z
//     .number({ message: "amount must be a number" })
//     .positive({ message: "amount must be greater than 0" }),
//   description: z.string().optional(),
//   expenseDate: z.string({
//     message: "expenseDate must be a string in YYYY-MM-DD format",
//   }),
//   paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//   receiptUrl: z.string().optional(),
//   // NEW - which cash bucket this expense should genuinely be deducted
//   // from. Only meaningful when paymentMode is CASH - a CARD/UPI
//   // expense never touches the drawer, so this is simply ignored in
//   // that case. Defaults to "petty" in expense.service.ts if omitted.
//   fundSource: z.enum(["main", "petty"]).optional(),
// });

// export type CreateExpenseDTO = z.infer<typeof createExpenseSchema>;

// // remarks is REQUIRED on every edit - this is the whole point of the
// // audit trail. Without a reason, an edit can't be told apart from a
// // mistake or something worth investigating later.
// export const updateExpenseSchema = z
//   .object({
//     category: z
//       .enum([
//         "rent",
//         "utilities",
//         "salaries",
//         "maintenance",
//         "inventory",
//         "marketing",
//         "other",
//       ])
//       .optional(),
//     amount: z.number().positive().optional(),
//     description: z.string().optional(),
//     expenseDate: z.string().optional(),
//     paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
//     receiptUrl: z.string().optional(),
//     // NEW - same as above, editable independently of amount/category.
//     fundSource: z.enum(["main", "petty"]).optional(),
//     remarks: z
//       .string({ message: "remarks is required when editing an expense" })
//       .min(3, {
//         message: "remarks must explain why this expense is being edited",
//       }),
//   })
//   .refine(
//     (data) =>
//       Object.keys(data).some(
//         (key) =>
//           key !== "remarks" && data[key as keyof typeof data] !== undefined,
//       ),
//     { message: "At least one field besides remarks must be changed" },
//   );

// export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

import { z } from "zod";

export const createExpenseSchema = z
  .object({
    locationId: z
      .string({ message: "locationId must be a string" })
      .uuid({ message: "locationId must be a valid UUID" }),
    category: z.enum([
      "rent",
      "utilities",
      "salaries",
      "maintenance",
      "inventory",
      "marketing",
      "other",
    ]),
    // NEW - required when category is "other", genuinely ignored
    // otherwise. Kept short (50 chars) so it reads well as a badge/
    // pill in the UI, not a full sentence.
    customCategoryLabel: z
      .string()
      .max(50, { message: "Keep this under 50 characters" })
      .optional(),
    amount: z
      .number({ message: "amount must be a number" })
      .positive({ message: "amount must be greater than 0" }),
    description: z.string().optional(),
    expenseDate: z.string({
      message: "expenseDate must be a string in YYYY-MM-DD format",
    }),
    paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
    receiptUrl: z.string().optional(),
    fundSource: z.enum(["main", "petty"]).optional(),
    // NEW - only meaningful when a receiptUrl is actually attached;
    // expense.service.ts silently drops this to null whenever
    // receiptUrl is absent, so sending it on a no-bill expense is
    // harmless, not an error.
    billType: z.enum(["gst", "non_gst"]).optional(),
  })
  .refine(
    (data) =>
      data.category !== "other" ||
      (data.customCategoryLabel && data.customCategoryLabel.trim().length > 0),
    {
      message: "Enter what this expense was for when category is 'Other'",
      path: ["customCategoryLabel"],
    },
  );

export type CreateExpenseDTO = z.infer<typeof createExpenseSchema>;

// remarks is REQUIRED on every edit - this is the whole point of the
// audit trail. Without a reason, an edit can't be told apart from a
// mistake or something worth investigating later.
export const updateExpenseSchema = z
  .object({
    category: z
      .enum([
        "rent",
        "utilities",
        "salaries",
        "maintenance",
        "inventory",
        "marketing",
        "other",
      ])
      .optional(),
    customCategoryLabel: z.string().max(50).optional(),
    amount: z.number().positive().optional(),
    description: z.string().optional(),
    expenseDate: z.string().optional(),
    paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
    receiptUrl: z.string().optional(),
    fundSource: z.enum(["main", "petty"]).optional(),
    // NEW - same meaning and same auto-drop-to-null rule as
    // createExpenseSchema's own field above.
    billType: z.enum(["gst", "non_gst"]).optional(),
    remarks: z
      .string({ message: "remarks is required when editing an expense" })
      .min(3, {
        message: "remarks must explain why this expense is being edited",
      }),
  })
  .refine(
    (data) =>
      Object.keys(data).some(
        (key) =>
          key !== "remarks" && data[key as keyof typeof data] !== undefined,
      ),
    { message: "At least one field besides remarks must be changed" },
  )
  .refine(
    (data) =>
      data.category !== "other" ||
      (data.customCategoryLabel && data.customCategoryLabel.trim().length > 0),
    {
      message: "Enter what this expense was for when category is 'Other'",
      path: ["customCategoryLabel"],
    },
  );

export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

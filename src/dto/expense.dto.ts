import { z } from "zod";

export const createExpenseSchema = z.object({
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
  amount: z
    .number({ message: "amount must be a number" })
    .positive({ message: "amount must be greater than 0" }),
  description: z.string().optional(),
  expenseDate: z.string({
    message: "expenseDate must be a string in YYYY-MM-DD format",
  }),
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  receiptUrl: z.string().optional(),
});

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
    amount: z.number().positive().optional(),
    description: z.string().optional(),
    expenseDate: z.string().optional(),
    paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
    receiptUrl: z.string().optional(),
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
  );

export type UpdateExpenseDTO = z.infer<typeof updateExpenseSchema>;

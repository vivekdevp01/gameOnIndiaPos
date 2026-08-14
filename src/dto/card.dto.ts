import { z } from "zod";

// Issue a new card to an EXISTING customer (a second card, a replacement
// for a lost one, etc.) - can also carry an initial load, same as a
// brand-new registration would.
export const issueCardSchema = z.object({
  customerId: z
    .string({ message: "customerId must be a string" })
    .uuid({ message: "customerId must be a valid UUID" }),
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  rfidUid: z
    .string({ message: "rfidUid must be a string" })
    .min(4, { message: "rfidUid looks too short to be real" }),
  expireDate: z
    .string({ message: "expireDate must be a string in YYYY-MM-DD format" })
    .optional(),
  initialMainAmount: z
    .number({ message: "initialMainAmount must be a number" })
    .min(0)
    .optional(),
  initialBonusAmount: z
    .number({ message: "initialBonusAmount must be a number" })
    .min(0)
    .optional(),
});

export type IssueCardDTO = z.infer<typeof issueCardSchema>;

// The everyday flow - one form, one submit: customer + card + first
// recharge, created together. Matches the old software's "fill details,
// pick a quick-payment tile, hit Make Request" screen exactly.
const paymentSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

export const registerCustomerWithCardSchema = z.object({
  name: z.string({ message: "name is required" }).min(2),
  phone: z.string({ message: "phone is required" }).min(10).max(20),
  email: z.string().email().optional(),
  dob: z.string().optional(),
  locationId: z.string({ message: "locationId is required" }).uuid(),
  rfidUid: z.string({ message: "rfidUid is required" }).min(1),
  expireDate: z.string().optional(),
  initialMainAmount: z.number().min(0).optional(),
  initialBonusAmount: z.number().min(0).optional(),
  // Only meaningful when an initial balance is actually being
  // collected. Optional overall, since a $0 card issue has nothing to
  // record a payment mode for.
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  splits: z
    .array(paymentSplitSchema)
    .min(2, { message: "A split payment needs at least 2 tenders" })
    .optional(),
});
export type RegisterCustomerWithCardDTO = z.infer<
  typeof registerCustomerWithCardSchema
>;

// Replaces a lost/misplaced card - the old card is marked "lost" and its
// balance + points move to the new card, so a customer never loses money
// just because their physical card went missing. reason/remarks give a
// permanent accountability trail; feeAmount defaults to the tenant's
// configured minimum when omitted (enforced in card.service.ts), and can
// be waived to 0 or split across tenders like any other payment.
const feeSplitSchema = z.object({
  paymentMode: z.enum(["CASH", "CARD", "UPI"]),
  amount: z.number().positive(),
});

export const reissueCardSchema = z.object({
  oldCardId: z
    .string({ message: "oldCardId must be a string" })
    .uuid({ message: "oldCardId must be a valid UUID" }),
  newRfidUid: z
    .string({ message: "newRfidUid must be a string" })
    .min(4, { message: "newRfidUid looks too short to be real" }),
  locationId: z
    .string({ message: "locationId must be a string" })
    .uuid({ message: "locationId must be a valid UUID" }),
  reason: z.enum(["lost", "damaged", "stolen", "other"], {
    message: "reason is required",
  }),
  remarks: z.string().optional(),
  feeAmount: z.number().min(0).optional(),
  paymentMode: z.enum(["CASH", "CARD", "UPI"]).optional(),
  splits: z.array(feeSplitSchema).min(2).optional(),
});
export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

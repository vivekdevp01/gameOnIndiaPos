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

// Replaces a lost/misplaced card - the old card is marked "lost" and its
// balance + points move to the new card, so a customer never loses money
// just because their physical card went missing.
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
});

export type ReissueCardDTO = z.infer<typeof reissueCardSchema>;

// The everyday flow - one form, one submit: customer + card + first
// recharge, created together. Matches the old software's "fill details,
// pick a quick-payment tile, hit Make Request" screen exactly.
export const registerCustomerWithCardSchema = z.object({
  name: z
    .string({ message: "Name must be a string" })
    .min(2, { message: "Name must be at least 2 characters" }),
  phone: z
    .string({ message: "Phone must be a string" })
    .min(10, { message: "Phone must be at least 10 digits" }),
  email: z
    .string({ message: "Email must be a string" })
    .email({ message: "Email must be a valid email address" })
    .optional(),
  dob: z
    .string({ message: "DOB must be a string in YYYY-MM-DD format" })
    .optional(),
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

export type RegisterCustomerWithCardDTO = z.infer<
  typeof registerCustomerWithCardSchema
>;

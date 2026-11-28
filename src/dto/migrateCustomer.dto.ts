// // // dto/migrateCustomer.dto.ts
// // //
// // // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // // customer's balance always starts at what they actually paid today
// // // (validated against paymentMode/splits). A migrated legacy customer's
// // // balance is a manual figure the cashier reads off a different piece
// // // of software's screen - there's no payment happening today at all,
// // // so this DTO deliberately has no paymentMode/splits fields, and the
// // // three balance fields are freely settable to whatever the old system
// // // showed, including zero.
// // import { z } from "zod";

// // export const migrateLegacyCustomerSchema = z.object({
// //   name: z.string().min(2, "Name must be at least 2 characters"),
// //   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
// //   email: z.string().email().optional(),
// //   // FIXED - DOB is now mandatory for a migrated legacy customer too,
// //   // same as a fresh registration. Previously optional, which is why
// //   // it had no field on the migration modal at all.
// //   dob: z
// //     .string()
// //     .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
// //   locationId: z.string().uuid(),
// //   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
// //   // What the old software's screen showed - typed in by the cashier,
// //   // not calculated. Each defaults to 0 since a legacy customer might
// //   // only have had, say, tickets and no cash balance.
// //   legacyMainBalance: z.number().min(0).default(0),
// //   legacyBonusBalance: z.number().min(0).default(0),
// //   legacyTicketBalance: z.number().int().min(0).default(0),
// //   // Optional - purely for the cashier's own audit trail (e.g. "Old
// //   // Card #4521" or a name/ID from the legacy system), shown later in
// //   // the Migration Report so a mismatch can be traced back to the
// //   // original record if a customer ever disputes their migrated
// //   // balance.
// //   legacyReference: z.string().max(255).optional(),
// //   remarks: z.string().max(500).optional(),
// //   // NEW (Card Categories, final phase) - same manual override as
// //   // registerCustomerWithCardSchema's categoryId. A migrated customer
// //   // still gets handed a REAL physical card today, so it draws from
// //   // card_category_stock exactly like a fresh registration does.
// //   categoryId: z.string().uuid().optional(),
// // });

// // export type MigrateLegacyCustomerDTO = z.infer<
// //   typeof migrateLegacyCustomerSchema
// // >;

// // // // dto/migrateCustomer.dto.ts
// // // //
// // // // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // // // customer's balance always starts at what they actually paid today
// // // // (validated against paymentMode/splits). A migrated legacy customer's
// // // // balance is a manual figure the cashier reads off a different piece
// // // // of software's screen - there's no payment happening today at all,
// // // // so this DTO deliberately has no paymentMode/splits fields, and the
// // // // three balance fields are freely settable to whatever the old system
// // // // showed, including zero.
// // // import { z } from "zod";

// // // export const migrateLegacyCustomerSchema = z.object({
// // //   name: z.string().min(2, "Name must be at least 2 characters"),
// // //   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
// // //   email: z.string().email().optional(),
// // //   dob: z.string().optional(),
// // //   locationId: z.string().uuid(),
// // //   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
// // //   // What the old software's screen showed - typed in by the cashier,
// // //   // not calculated. Each defaults to 0 since a legacy customer might
// // //   // only have had, say, tickets and no cash balance.
// // //   legacyMainBalance: z.number().min(0).default(0),
// // //   legacyBonusBalance: z.number().min(0).default(0),
// // //   legacyTicketBalance: z.number().int().min(0).default(0),
// // //   // Optional - purely for the cashier's own audit trail (e.g. "Old
// // //   // Card #4521" or a name/ID from the legacy system), shown later in
// // //   // the Migration Report so a mismatch can be traced back to the
// // //   // original record if a customer ever disputes their migrated
// // //   // balance.
// // //   legacyReference: z.string().max(255).optional(),
// // //   remarks: z.string().max(500).optional(),
// // // });

// // // export type MigrateLegacyCustomerDTO = z.infer<
// // //   typeof migrateLegacyCustomerSchema
// // // >;

// // // dto/migrateCustomer.dto.ts
// // //
// // // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // // customer's balance always starts at what they actually paid today
// // // (validated against paymentMode/splits). A migrated legacy customer's
// // // balance is a manual figure the cashier reads off a different piece
// // // of software's screen - there's no payment happening today at all,
// // // so this DTO deliberately has no paymentMode/splits fields, and the
// // // three balance fields are freely settable to whatever the old system
// // // showed, including zero.
// // import { z } from "zod";

// // export const migrateLegacyCustomerSchema = z.object({
// //   name: z.string().min(2, "Name must be at least 2 characters"),
// //   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
// //   email: z.string().email().optional(),
// //   dob: z.string().optional(),
// //   locationId: z.string().uuid(),
// //   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
// //   // What the old software's screen showed - typed in by the cashier,
// //   // not calculated. Each defaults to 0 since a legacy customer might
// //   // only have had, say, tickets and no cash balance.
// //   legacyMainBalance: z.number().min(0).default(0),
// //   legacyBonusBalance: z.number().min(0).default(0),
// //   legacyTicketBalance: z.number().int().min(0).default(0),
// //   // Optional - purely for the cashier's own audit trail (e.g. "Old
// //   // Card #4521" or a name/ID from the legacy system), shown later in
// //   // the Migration Report so a mismatch can be traced back to the
// //   // original record if a customer ever disputes their migrated
// //   // balance.
// //   legacyReference: z.string().max(255).optional(),
// //   remarks: z.string().max(500).optional(),
// //   // NEW (Card Categories, final phase) - same manual override as
// //   // registerCustomerWithCardSchema's categoryId. A migrated customer
// //   // still gets handed a REAL physical card today, so it draws from
// //   // card_category_stock exactly like a fresh registration does.
// //   categoryId: z.string().uuid().optional(),
// // });

// // export type MigrateLegacyCustomerDTO = z.infer<
// //   typeof migrateLegacyCustomerSchema
// // >;

// // // dto/migrateCustomer.dto.ts
// // //
// // // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // // customer's balance always starts at what they actually paid today
// // // (validated against paymentMode/splits). A migrated legacy customer's
// // // balance is a manual figure the cashier reads off a different piece
// // // of software's screen - there's no payment happening today at all,
// // // so this DTO deliberately has no paymentMode/splits fields, and the
// // // three balance fields are freely settable to whatever the old system
// // // showed, including zero.
// // import { z } from "zod";

// // export const migrateLegacyCustomerSchema = z.object({
// //   name: z.string().min(2, "Name must be at least 2 characters"),
// //   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
// //   email: z.string().email().optional(),
// //   dob: z.string().optional(),
// //   locationId: z.string().uuid(),
// //   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
// //   // What the old software's screen showed - typed in by the cashier,
// //   // not calculated. Each defaults to 0 since a legacy customer might
// //   // only have had, say, tickets and no cash balance.
// //   legacyMainBalance: z.number().min(0).default(0),
// //   legacyBonusBalance: z.number().min(0).default(0),
// //   legacyTicketBalance: z.number().int().min(0).default(0),
// //   // Optional - purely for the cashier's own audit trail (e.g. "Old
// //   // Card #4521" or a name/ID from the legacy system), shown later in
// //   // the Migration Report so a mismatch can be traced back to the
// //   // original record if a customer ever disputes their migrated
// //   // balance.
// //   legacyReference: z.string().max(255).optional(),
// //   remarks: z.string().max(500).optional(),
// // });

// // export type MigrateLegacyCustomerDTO = z.infer<
// //   typeof migrateLegacyCustomerSchema
// // >;

// // dto/migrateCustomer.dto.ts
// //
// // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // customer's balance always starts at what they actually paid today
// // (validated against paymentMode/splits). A migrated legacy customer's
// // balance is a manual figure the cashier reads off a different piece
// // of software's screen - there's no payment happening today at all,
// // so this DTO deliberately has no paymentMode/splits fields, and the
// // three balance fields are freely settable to whatever the old system
// // showed, including zero.
// import { z } from "zod";

// export const migrateLegacyCustomerSchema = z.object({
//   name: z.string().min(2, "Name must be at least 2 characters"),
//   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
//   email: z.string().email().optional(),
//   // FIXED - DOB is now mandatory for a migrated legacy customer too,
//   // same as a fresh registration. Previously optional, which is why
//   // it had no field on the migration modal at all.
//   dob: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
//   locationId: z.string().uuid(),
//   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
//   // What the old software's screen showed - typed in by the cashier,
//   // not calculated. Each defaults to 0 since a legacy customer might
//   // only have had, say, tickets and no cash balance.
//   legacyMainBalance: z.number().min(0).default(0),
//   legacyBonusBalance: z.number().min(0).default(0),
//   legacyTicketBalance: z.number().int().min(0).default(0),
//   // Optional - purely for the cashier's own audit trail (e.g. "Old
//   // Card #4521" or a name/ID from the legacy system), shown later in
//   // the Migration Report so a mismatch can be traced back to the
//   // original record if a customer ever disputes their migrated
//   // balance.
//   legacyReference: z.string().max(255).optional(),
//   remarks: z.string().max(500).optional(),
//   // NEW (Card Categories, final phase) - same manual override as
//   // registerCustomerWithCardSchema's categoryId. A migrated customer
//   // still gets handed a REAL physical card today, so it draws from
//   // card_category_stock exactly like a fresh registration does.
//   categoryId: z.string().uuid().optional(),

//   // NEW (Secure legacy migration) - all optional, so with the feature OFF
//   // the request is exactly what it always was.
//   // In "enforce" mode the balances come ONLY from these signed codes.
//   migrationCodes: z.array(z.string().min(20).max(2000)).max(10).optional(),
//   otpChallengeId: z.string().uuid().optional(),
//   approvalChallengeId: z.string().uuid().optional(),
//   idProof: z
//     .object({
//       type: z.enum([
//         "aadhaar",
//         "pan",
//         "driving_licence",
//         "voter_id",
//         "passport",
//         "other",
//       ]),
//       last4: z.string().regex(/^[A-Za-z0-9]{4}$/),
//     })
//     .optional(),
//   reason: z.string().min(10).max(500).optional(),
// });

// export type MigrateLegacyCustomerDTO = z.infer<
//   typeof migrateLegacyCustomerSchema
// >;

// // dto/migrateCustomer.dto.ts
// //
// // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // customer's balance always starts at what they actually paid today
// // (validated against paymentMode/splits). A migrated legacy customer's
// // balance is a manual figure the cashier reads off a different piece
// // of software's screen - there's no payment happening today at all,
// // so this DTO deliberately has no paymentMode/splits fields, and the
// // three balance fields are freely settable to whatever the old system
// // showed, including zero.
// import { z } from "zod";

// export const migrateLegacyCustomerSchema = z.object({
//   name: z.string().min(2, "Name must be at least 2 characters"),
//   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
//   email: z.string().email().optional(),
//   // FIXED - DOB is now mandatory for a migrated legacy customer too,
//   // same as a fresh registration. Previously optional, which is why
//   // it had no field on the migration modal at all.
//   dob: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
//   locationId: z.string().uuid(),
//   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
//   // What the old software's screen showed - typed in by the cashier,
//   // not calculated. Each defaults to 0 since a legacy customer might
//   // only have had, say, tickets and no cash balance.
//   legacyMainBalance: z.number().min(0).default(0),
//   legacyBonusBalance: z.number().min(0).default(0),
//   legacyTicketBalance: z.number().int().min(0).default(0),
//   // Optional - purely for the cashier's own audit trail (e.g. "Old
//   // Card #4521" or a name/ID from the legacy system), shown later in
//   // the Migration Report so a mismatch can be traced back to the
//   // original record if a customer ever disputes their migrated
//   // balance.
//   legacyReference: z.string().max(255).optional(),
//   remarks: z.string().max(500).optional(),
//   // NEW (Card Categories, final phase) - same manual override as
//   // registerCustomerWithCardSchema's categoryId. A migrated customer
//   // still gets handed a REAL physical card today, so it draws from
//   // card_category_stock exactly like a fresh registration does.
//   categoryId: z.string().uuid().optional(),
// });

// export type MigrateLegacyCustomerDTO = z.infer<
//   typeof migrateLegacyCustomerSchema
// >;

// // // dto/migrateCustomer.dto.ts
// // //
// // // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // // customer's balance always starts at what they actually paid today
// // // (validated against paymentMode/splits). A migrated legacy customer's
// // // balance is a manual figure the cashier reads off a different piece
// // // of software's screen - there's no payment happening today at all,
// // // so this DTO deliberately has no paymentMode/splits fields, and the
// // // three balance fields are freely settable to whatever the old system
// // // showed, including zero.
// // import { z } from "zod";

// // export const migrateLegacyCustomerSchema = z.object({
// //   name: z.string().min(2, "Name must be at least 2 characters"),
// //   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
// //   email: z.string().email().optional(),
// //   dob: z.string().optional(),
// //   locationId: z.string().uuid(),
// //   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
// //   // What the old software's screen showed - typed in by the cashier,
// //   // not calculated. Each defaults to 0 since a legacy customer might
// //   // only have had, say, tickets and no cash balance.
// //   legacyMainBalance: z.number().min(0).default(0),
// //   legacyBonusBalance: z.number().min(0).default(0),
// //   legacyTicketBalance: z.number().int().min(0).default(0),
// //   // Optional - purely for the cashier's own audit trail (e.g. "Old
// //   // Card #4521" or a name/ID from the legacy system), shown later in
// //   // the Migration Report so a mismatch can be traced back to the
// //   // original record if a customer ever disputes their migrated
// //   // balance.
// //   legacyReference: z.string().max(255).optional(),
// //   remarks: z.string().max(500).optional(),
// // });

// // export type MigrateLegacyCustomerDTO = z.infer<
// //   typeof migrateLegacyCustomerSchema
// // >;

// // dto/migrateCustomer.dto.ts
// //
// // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // customer's balance always starts at what they actually paid today
// // (validated against paymentMode/splits). A migrated legacy customer's
// // balance is a manual figure the cashier reads off a different piece
// // of software's screen - there's no payment happening today at all,
// // so this DTO deliberately has no paymentMode/splits fields, and the
// // three balance fields are freely settable to whatever the old system
// // showed, including zero.
// import { z } from "zod";

// export const migrateLegacyCustomerSchema = z.object({
//   name: z.string().min(2, "Name must be at least 2 characters"),
//   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
//   email: z.string().email().optional(),
//   dob: z.string().optional(),
//   locationId: z.string().uuid(),
//   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
//   // What the old software's screen showed - typed in by the cashier,
//   // not calculated. Each defaults to 0 since a legacy customer might
//   // only have had, say, tickets and no cash balance.
//   legacyMainBalance: z.number().min(0).default(0),
//   legacyBonusBalance: z.number().min(0).default(0),
//   legacyTicketBalance: z.number().int().min(0).default(0),
//   // Optional - purely for the cashier's own audit trail (e.g. "Old
//   // Card #4521" or a name/ID from the legacy system), shown later in
//   // the Migration Report so a mismatch can be traced back to the
//   // original record if a customer ever disputes their migrated
//   // balance.
//   legacyReference: z.string().max(255).optional(),
//   remarks: z.string().max(500).optional(),
//   // NEW (Card Categories, final phase) - same manual override as
//   // registerCustomerWithCardSchema's categoryId. A migrated customer
//   // still gets handed a REAL physical card today, so it draws from
//   // card_category_stock exactly like a fresh registration does.
//   categoryId: z.string().uuid().optional(),
// });

// export type MigrateLegacyCustomerDTO = z.infer<
//   typeof migrateLegacyCustomerSchema
// >;

// // dto/migrateCustomer.dto.ts
// //
// // Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// // customer's balance always starts at what they actually paid today
// // (validated against paymentMode/splits). A migrated legacy customer's
// // balance is a manual figure the cashier reads off a different piece
// // of software's screen - there's no payment happening today at all,
// // so this DTO deliberately has no paymentMode/splits fields, and the
// // three balance fields are freely settable to whatever the old system
// // showed, including zero.
// import { z } from "zod";

// export const migrateLegacyCustomerSchema = z.object({
//   name: z.string().min(2, "Name must be at least 2 characters"),
//   phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
//   email: z.string().email().optional(),
//   dob: z.string().optional(),
//   locationId: z.string().uuid(),
//   rfidUid: z.string().min(1, "RFID is required - tap the new card"),
//   // What the old software's screen showed - typed in by the cashier,
//   // not calculated. Each defaults to 0 since a legacy customer might
//   // only have had, say, tickets and no cash balance.
//   legacyMainBalance: z.number().min(0).default(0),
//   legacyBonusBalance: z.number().min(0).default(0),
//   legacyTicketBalance: z.number().int().min(0).default(0),
//   // Optional - purely for the cashier's own audit trail (e.g. "Old
//   // Card #4521" or a name/ID from the legacy system), shown later in
//   // the Migration Report so a mismatch can be traced back to the
//   // original record if a customer ever disputes their migrated
//   // balance.
//   legacyReference: z.string().max(255).optional(),
//   remarks: z.string().max(500).optional(),
// });

// export type MigrateLegacyCustomerDTO = z.infer<
//   typeof migrateLegacyCustomerSchema
// >;

// dto/migrateCustomer.dto.ts
//
// Separate from RegisterCustomerWithCardDTO on purpose. A brand-new
// customer's balance always starts at what they actually paid today
// (validated against paymentMode/splits). A migrated legacy customer's
// balance is a manual figure the cashier reads off a different piece
// of software's screen - there's no payment happening today at all,
// so this DTO deliberately has no paymentMode/splits fields, and the
// three balance fields are freely settable to whatever the old system
// showed, including zero.
import { z } from "zod";

export const migrateLegacyCustomerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits"),
  email: z.string().email().optional(),
  // FIXED - DOB is now mandatory for a migrated legacy customer too,
  // same as a fresh registration. Previously optional, which is why
  // it had no field on the migration modal at all.
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "DOB must be in YYYY-MM-DD format"),
  locationId: z.string().uuid(),
  rfidUid: z.string().min(1, "RFID is required - tap the new card"),
  // What the old software's screen showed - typed in by the cashier,
  // not calculated. Each defaults to 0 since a legacy customer might
  // only have had, say, tickets and no cash balance.
  legacyMainBalance: z.number().min(0).default(0),
  legacyBonusBalance: z.number().min(0).default(0),
  legacyTicketBalance: z.number().int().min(0).default(0),
  // Optional - purely for the cashier's own audit trail (e.g. "Old
  // Card #4521" or a name/ID from the legacy system), shown later in
  // the Migration Report so a mismatch can be traced back to the
  // original record if a customer ever disputes their migrated
  // balance.
  legacyReference: z.string().max(255).optional(),
  remarks: z.string().max(500).optional(),
  // NEW (Card Categories, final phase) - same manual override as
  // registerCustomerWithCardSchema's categoryId. A migrated customer
  // still gets handed a REAL physical card today, so it draws from
  // card_category_stock exactly like a fresh registration does.
  categoryId: z.string().uuid().optional(),

  // NEW (Secure legacy migration) - all optional, so with the feature OFF
  // the request is exactly what it always was.
  // In "enforce" mode the balances come ONLY from these signed codes.
  migrationCodes: z.array(z.string().min(20).max(2000)).max(10).optional(),
  // Cashier ticked "give the VIP goodwill bonus" (ignored unless eligible).
  applyVipBonus: z.boolean().optional(),
  otpChallengeId: z.string().uuid().optional(),
  approvalChallengeId: z.string().uuid().optional(),
  idProof: z
    .object({
      type: z.enum([
        "aadhaar",
        "pan",
        "driving_licence",
        "voter_id",
        "passport",
        "other",
      ]),
      last4: z.string().regex(/^[A-Za-z0-9]{4}$/),
    })
    .optional(),
  reason: z.string().min(10).max(500).optional(),
});

export type MigrateLegacyCustomerDTO = z.infer<
  typeof migrateLegacyCustomerSchema
>;

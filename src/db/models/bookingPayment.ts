// // src/db/models/bookingPayment.ts
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Booking from "./booking";
// import User from "./user";

// class BookingPayment extends Model<
//   InferAttributes<BookingPayment>,
//   InferCreationAttributes<BookingPayment>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare bookingId: string;
//   declare amount: string; // DECIMAL returns as string from mysql2 - never coerce to number for money math
//   declare tender: "cash" | "card" | "upi";
//   declare notes: string | null;
//   declare recordedBy: string;
//   // NEW - edit tracking for a mistaken tender (advance taken via UPI,
//   // recorded as cash in the rush), same pattern as WalletTransaction's
//   // payment-mode edit. Deliberately does NOT make this record freely
//   // mutable - the model's own original comment ("a payment record is
//   // never edited, only ever appended") still holds for the amount and
//   // everything else; only the tender itself can be corrected, and only
//   // with a reason on file for why.
//   declare originalTender: "cash" | "card" | "upi" | null;
//   declare tenderEditedBy: string | null;
//   declare tenderEditedAt: Date | null;
//   declare tenderEditReason: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// BookingPayment.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Tenant, key: "id" },
//     },
//     bookingId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Booking, key: "id" },
//     },
//     amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     tender: {
//       type: DataTypes.ENUM("cash", "card", "upi"),
//       allowNull: false,
//     },
//     notes: { type: DataTypes.STRING(255), allowNull: true },
//     recordedBy: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     originalTender: {
//       type: DataTypes.ENUM("cash", "card", "upi"),
//       allowNull: true,
//     },
//     tenderEditedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     tenderEditedAt: { type: DataTypes.DATE, allowNull: true },
//     tenderEditReason: { type: DataTypes.TEXT, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "booking_payments",
//     sequelize,
//     underscored: true,
//     timestamps: false, // no updated_at column - the amount/tender itself is still never freely edited, only corrected via the explicit, tracked edit path above
//   },
// );

// Tenant.hasMany(BookingPayment, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// BookingPayment.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });

// Booking.hasMany(BookingPayment, {
//   foreignKey: "bookingId",
//   as: "Payments",
//   onDelete: "RESTRICT",
// });
// BookingPayment.belongsTo(Booking, {
//   foreignKey: "bookingId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(BookingPayment, {
//   foreignKey: "recordedBy",
//   as: "RecordedBookingPayments",
//   onDelete: "RESTRICT",
// });
// BookingPayment.belongsTo(User, {
//   foreignKey: "recordedBy",
//   as: "RecordedByUser",
//   onDelete: "RESTRICT",
// });

// // Third User association, own alias - same reasoning documented on
// // WalletTransaction: a bare hasMany() defaults to the target model's
// // plural name, and two associations sharing that default alias fail
// // silently at model-load time.
// User.hasMany(BookingPayment, {
//   foreignKey: "tenderEditedBy",
//   onDelete: "RESTRICT",
//   as: "TenderEditedBookingPayments",
// });
// BookingPayment.belongsTo(User, {
//   foreignKey: "tenderEditedBy",
//   onDelete: "RESTRICT",
//   as: "TenderEditor",
// });

// export default BookingPayment;

// src/db/models/bookingPayment.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Booking from "./booking";
import User from "./user";

class BookingPayment extends Model<
  InferAttributes<BookingPayment>,
  InferCreationAttributes<BookingPayment>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare bookingId: string;
  declare amount: string; // DECIMAL returns as string from mysql2 - never coerce to number for money math
  declare tender: "cash" | "card" | "upi";
  declare notes: string | null;
  declare recordedBy: string;
  // NEW - edit tracking for a mistaken tender (advance taken via UPI,
  // recorded as cash in the rush), same pattern as WalletTransaction's
  // payment-mode edit. Deliberately does NOT make this record freely
  // mutable - the model's own original comment ("a payment record is
  // never edited, only ever appended") still holds for the amount and
  // everything else; only the tender itself can be corrected, and only
  // with a reason on file for why.
  declare originalTender: "cash" | "card" | "upi" | null;
  declare tenderEditedBy: string | null;
  declare tenderEditedAt: Date | null;
  declare tenderEditReason: string | null;
  // NEW (Phase 1) - a refund is its own row with a NEGATIVE amount that points
  // back at the payment it undoes. Nothing is deleted, so every existing sum
  // of `amount` nets it off by itself.
  declare kind: CreationOptional<"payment" | "refund">;
  declare refundOfPaymentId: string | null;
  // NEW (Phase 1) - key made by the screen for ONE attempt; a double tap or a
  // network retry with the same key is answered, never recorded twice.
  declare clientRequestId: string | null;
  declare createdAt: CreationOptional<Date>;
}

BookingPayment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    bookingId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Booking, key: "id" },
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    tender: {
      type: DataTypes.ENUM("cash", "card", "upi"),
      allowNull: false,
    },
    notes: { type: DataTypes.STRING(255), allowNull: true },
    recordedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    originalTender: {
      type: DataTypes.ENUM("cash", "card", "upi"),
      allowNull: true,
    },
    tenderEditedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    tenderEditedAt: { type: DataTypes.DATE, allowNull: true },
    tenderEditReason: { type: DataTypes.TEXT, allowNull: true },
    kind: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "payment",
    },
    refundOfPaymentId: { type: DataTypes.UUID, allowNull: true },
    clientRequestId: { type: DataTypes.STRING(64), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "booking_payments",
    sequelize,
    underscored: true,
    timestamps: false, // no updated_at column - the amount/tender itself is still never freely edited, only corrected via the explicit, tracked edit path above
  },
);

Tenant.hasMany(BookingPayment, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
BookingPayment.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Booking.hasMany(BookingPayment, {
  foreignKey: "bookingId",
  as: "Payments",
  onDelete: "RESTRICT",
});
BookingPayment.belongsTo(Booking, {
  foreignKey: "bookingId",
  onDelete: "RESTRICT",
});

User.hasMany(BookingPayment, {
  foreignKey: "recordedBy",
  as: "RecordedBookingPayments",
  onDelete: "RESTRICT",
});
BookingPayment.belongsTo(User, {
  foreignKey: "recordedBy",
  as: "RecordedByUser",
  onDelete: "RESTRICT",
});

// Third User association, own alias - same reasoning documented on
// WalletTransaction: a bare hasMany() defaults to the target model's
// plural name, and two associations sharing that default alias fail
// silently at model-load time.
User.hasMany(BookingPayment, {
  foreignKey: "tenderEditedBy",
  onDelete: "RESTRICT",
  as: "TenderEditedBookingPayments",
});
BookingPayment.belongsTo(User, {
  foreignKey: "tenderEditedBy",
  onDelete: "RESTRICT",
  as: "TenderEditor",
});

export default BookingPayment;

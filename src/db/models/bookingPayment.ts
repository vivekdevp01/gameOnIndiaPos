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
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "booking_payments",
    sequelize,
    underscored: true,
    timestamps: false, // no updated_at column - a payment record is never edited, only ever appended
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

export default BookingPayment;

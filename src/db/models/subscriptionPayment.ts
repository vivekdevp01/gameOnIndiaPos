// db/models/subscriptionPayment.ts
//
// A real payment record - "this tenant paid ₹X for N months, on this
// date, recorded by this platform admin." Separate from
// Tenant.subscriptionExpiresAt (which is just the current computed
// expiry) - this is the actual history of every payment that led to
// that date, answering "since when has this tenant been paying us,
// and for how long has each payment covered."
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class SubscriptionPayment extends Model<
  InferAttributes<SubscriptionPayment>,
  InferCreationAttributes<SubscriptionPayment>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare amount: string; // DECIMAL returns as string - never coerce to number for money math
  declare monthsPaid: number;
  declare periodStart: string; // DATEONLY returns as "YYYY-MM-DD" string
  declare periodEnd: string;
  declare paymentMethod: string | null;
  declare notes: string | null;
  declare recordedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

SubscriptionPayment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    monthsPaid: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    periodStart: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    periodEnd: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    paymentMethod: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    recordedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "subscription_payments",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default SubscriptionPayment;

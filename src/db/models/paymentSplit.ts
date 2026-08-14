import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import WalletTransaction from "./walletTransaction";

class PaymentSplit extends Model<
  InferAttributes<PaymentSplit>,
  InferCreationAttributes<PaymentSplit>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare transactionId: string;
  declare paymentMode: "CASH" | "CARD" | "UPI";
  declare amount: string;
  declare createdAt: CreationOptional<Date>;
}

PaymentSplit.init(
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
    transactionId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: WalletTransaction, key: "id" },
    },
    paymentMode: {
      type: DataTypes.ENUM("CASH", "CARD", "UPI"),
      allowNull: false,
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "payment_splits",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(PaymentSplit, { foreignKey: "tenantId", onDelete: "RESTRICT" });
PaymentSplit.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
WalletTransaction.hasMany(PaymentSplit, {
  foreignKey: "transactionId",
  onDelete: "RESTRICT",
  as: "paymentSplits",
});
PaymentSplit.belongsTo(WalletTransaction, {
  foreignKey: "transactionId",
  onDelete: "RESTRICT",
});

export default PaymentSplit;
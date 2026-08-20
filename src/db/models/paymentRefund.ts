import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import PaymentOrder from "./paymentOrder";
import User from "./user";

class PaymentRefund extends Model<
  InferAttributes<PaymentRefund>,
  InferCreationAttributes<PaymentRefund>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare paymentOrderId: string;
  declare merchantRefundId: string;
  declare amount: string;
  declare reason: string | null;
  declare status: CreationOptional<"pending" | "success" | "failed">;
  declare gatewayRefundId: string | null;
  declare initiatedBy: string | null;
  declare webhookPayload: object | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PaymentRefund.init(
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
    paymentOrderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: PaymentOrder, key: "id" },
    },
    merchantRefundId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    reason: { type: DataTypes.STRING(255), allowNull: true },
    status: {
      type: DataTypes.ENUM("pending", "success", "failed"),
      allowNull: false,
      defaultValue: "pending",
    },
    gatewayRefundId: { type: DataTypes.STRING(128), allowNull: true },
    initiatedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    webhookPayload: { type: DataTypes.JSON, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "payment_refunds",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(PaymentRefund, { foreignKey: "tenantId", onDelete: "RESTRICT" });
PaymentRefund.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

PaymentOrder.hasMany(PaymentRefund, {
  foreignKey: "paymentOrderId",
  onDelete: "RESTRICT",
});
PaymentRefund.belongsTo(PaymentOrder, {
  foreignKey: "paymentOrderId",
  onDelete: "RESTRICT",
});

User.hasMany(PaymentRefund, {
  foreignKey: "initiatedBy",
  onDelete: "SET NULL",
});
PaymentRefund.belongsTo(User, {
  foreignKey: "initiatedBy",
  onDelete: "SET NULL",
});

export default PaymentRefund;

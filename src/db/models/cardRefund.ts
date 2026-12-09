import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

/**
 * One row per card balance refund (kind "balance") or per cash/UPI pay-back
 * made while reversing a sale (kind "reversal_payout"). This is the PROOF
 * record: who, when, how much, how it was paid back, what the customer had
 * originally paid with, and the bank / terminal reference. Rows are never
 * edited or deleted.
 */
class CardRefund extends Model<
  InferAttributes<CardRefund>,
  InferCreationAttributes<CardRefund>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare cardId: string;
  declare customerId: string | null;
  declare kind: "balance" | "reversal_payout";
  declare refundNumber: string;
  declare clientRequestId: string | null;
  declare amount: string;
  declare refundMode: "CASH" | "UPI" | "CARD" | "BANK" | "NONE";
  declare paidVia: string | null;
  declare cashAgainstDigital: CreationOptional<string>;
  /** a cash sale was reversed but the customer was paid back digitally, so the cash stayed in the drawer */
  declare cashKept: CreationOptional<string>;
  declare referenceNo: string | null;
  declare reasonCode: string;
  declare remarks: string | null;
  declare walletTransactionId: string | null;
  declare originalTransactionId: string | null;
  declare balanceBefore: string | null;
  declare balanceAfter: string | null;
  declare drawerPosted: CreationOptional<boolean>;
  declare businessDate: string;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
}

CardRefund.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    cardId: { type: DataTypes.UUID, allowNull: false },
    customerId: { type: DataTypes.UUID, allowNull: true },
    kind: {
      type: DataTypes.ENUM("balance", "reversal_payout"),
      allowNull: false,
    },
    refundNumber: { type: DataTypes.STRING(30), allowNull: false },
    clientRequestId: { type: DataTypes.STRING(64), allowNull: true },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    refundMode: {
      type: DataTypes.ENUM("CASH", "UPI", "CARD", "BANK", "NONE"),
      allowNull: false,
    },
    paidVia: { type: DataTypes.STRING(160), allowNull: true },
    cashAgainstDigital: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    cashKept: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    referenceNo: { type: DataTypes.STRING(100), allowNull: true },
    reasonCode: { type: DataTypes.STRING(40), allowNull: false },
    remarks: { type: DataTypes.STRING(500), allowNull: true },
    walletTransactionId: { type: DataTypes.UUID, allowNull: true },
    originalTransactionId: { type: DataTypes.UUID, allowNull: true },
    balanceBefore: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    balanceAfter: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    drawerPosted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    businessDate: { type: DataTypes.DATEONLY, allowNull: false },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_refunds",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default CardRefund;

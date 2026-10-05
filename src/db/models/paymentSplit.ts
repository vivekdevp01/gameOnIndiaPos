// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import WalletTransaction from "./walletTransaction";

// class PaymentSplit extends Model<
//   InferAttributes<PaymentSplit>,
//   InferCreationAttributes<PaymentSplit>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare transactionId: string;
//   declare paymentMode: "CASH" | "CARD" | "UPI";
//   declare amount: string;
//   declare createdAt: CreationOptional<Date>;
// }

// PaymentSplit.init(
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
//     transactionId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: WalletTransaction, key: "id" },
//     },
//     paymentMode: {
//       type: DataTypes.ENUM("CASH", "CARD", "UPI"),
//       allowNull: false,
//     },
//     amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "payment_splits",
//     sequelize,
//     underscored: true,
//     timestamps: false,
//   },
// );

// Tenant.hasMany(PaymentSplit, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// PaymentSplit.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// WalletTransaction.hasMany(PaymentSplit, {
//   foreignKey: "transactionId",
//   onDelete: "RESTRICT",
//   as: "paymentSplits",
// });
// PaymentSplit.belongsTo(WalletTransaction, {
//   foreignKey: "transactionId",
//   onDelete: "RESTRICT",
// });

// export default PaymentSplit;
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class PaymentSplit extends Model<
  InferAttributes<PaymentSplit>,
  InferCreationAttributes<PaymentSplit>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  // NEW (Phase B) - transactionId is now genuinely POLYMORPHIC: a
  // wallet_transactions.id when sourceType is "wallet_transaction"
  // (recharges, reissue fees), or a direct_sales.id when sourceType
  // is "direct_sale". Deliberately carries NO model-level foreign
  // key of its own - same pattern CashDrawerLedger's own
  // sourceType/sourceId pair already uses, for exactly the same
  // reason: a single column can't be FK-constrained to two different
  // tables. Before this, the column was hard-locked to
  // wallet_transactions only, which meant a split-payment direct
  // sale genuinely crashed with a foreign key error the instant it
  // tried to save its splits - confirmed live against a real
  // database before this fix.
  declare transactionId: string;
  declare sourceType: CreationOptional<"wallet_transaction" | "direct_sale">;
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
    transactionId: { type: DataTypes.UUID, allowNull: false },
    sourceType: {
      type: DataTypes.ENUM("wallet_transaction", "direct_sale"),
      allowNull: false,
      defaultValue: "wallet_transaction",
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
PaymentSplit.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
// NOTE (Phase B) - the WalletTransaction.hasMany(PaymentSplit)/
// belongsTo() association pair that used to live here is gone, since
// transactionId is no longer exclusively a wallet_transactions id.
// Every existing call site (card.service.ts's recharge() and
// registerCustomerWithCard()) only ever used the repository methods
// below, never this Sequelize association directly, so nothing reads
// through it - confirmed by checking every usage before removing it.

export default PaymentSplit;

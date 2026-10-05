// import {
//   CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Coupon from "./coupon";
// import Customer from "./customer";
// import Card from "./card";

// class CouponRedemption extends Model<
//   InferAttributes<CouponRedemption>,
//   InferCreationAttributes<CouponRedemption>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare couponId: string;
//   declare customerId: string;
//   declare cardId: string | null;
//   declare referenceId: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// CouponRedemption.init(
//   {
//     id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
//     tenantId: { type: DataTypes.UUID, allowNull: false, references: { model: Tenant, key: "id" } },
//     couponId: { type: DataTypes.UUID, allowNull: false, references: { model: Coupon, key: "id" } },
//     customerId: { type: DataTypes.UUID, allowNull: false, references: { model: Customer, key: "id" } },
//     cardId: { type: DataTypes.UUID, allowNull: true, references: { model: Card, key: "id" } },
//     referenceId: { type: DataTypes.STRING(255), allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "coupon_redemptions", sequelize, underscored: true, timestamps: false },
// );

// Tenant.hasMany(CouponRedemption, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// CouponRedemption.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Coupon.hasMany(CouponRedemption, { foreignKey: "couponId", onDelete: "RESTRICT" });
// CouponRedemption.belongsTo(Coupon, { foreignKey: "couponId", onDelete: "RESTRICT" });
// Customer.hasMany(CouponRedemption, { foreignKey: "customerId", onDelete: "RESTRICT" });
// CouponRedemption.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });
// Card.hasMany(CouponRedemption, { foreignKey: "cardId", onDelete: "SET NULL" });
// CouponRedemption.belongsTo(Card, { foreignKey: "cardId", onDelete: "SET NULL" });

// export default CouponRedemption;
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Coupon from "./coupon";
import Customer from "./customer";
import Card from "./card";
import WalletTransaction from "./walletTransaction";

class CouponRedemption extends Model<
  InferAttributes<CouponRedemption>,
  InferCreationAttributes<CouponRedemption>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare couponId: string;
  declare customerId: string;
  declare cardId: string | null;
  declare referenceId: string | null;
  // NEW (Phase A) - the exact sale this redemption was used on. Set
  // only by the new transactional consume path in coupon.service.ts
  // (recordUsageWithinTransaction); the legacy POST /coupons/:id/use
  // endpoint still writes NULL here, since it has no sale to point
  // at. A DB-level UNIQUE constraint on this column (see migration
  // 20261004120000) means a single sale can never end up linked to
  // two redemption rows.
  declare walletTransactionId: string | null;
  declare createdAt: CreationOptional<Date>;
}

CouponRedemption.init(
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
    couponId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Coupon, key: "id" },
    },
    customerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Customer, key: "id" },
    },
    cardId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Card, key: "id" },
    },
    referenceId: { type: DataTypes.STRING(255), allowNull: true },
    walletTransactionId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: WalletTransaction, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "coupon_redemptions",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(CouponRedemption, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
CouponRedemption.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
Coupon.hasMany(CouponRedemption, {
  foreignKey: "couponId",
  onDelete: "RESTRICT",
});
CouponRedemption.belongsTo(Coupon, {
  foreignKey: "couponId",
  onDelete: "RESTRICT",
});
Customer.hasMany(CouponRedemption, {
  foreignKey: "customerId",
  onDelete: "RESTRICT",
});
CouponRedemption.belongsTo(Customer, {
  foreignKey: "customerId",
  onDelete: "RESTRICT",
});
Card.hasMany(CouponRedemption, { foreignKey: "cardId", onDelete: "SET NULL" });
CouponRedemption.belongsTo(Card, {
  foreignKey: "cardId",
  onDelete: "SET NULL",
});

// NEW (Phase A)
WalletTransaction.hasOne(CouponRedemption, {
  foreignKey: "walletTransactionId",
  onDelete: "SET NULL",
  as: "couponRedemption",
});
CouponRedemption.belongsTo(WalletTransaction, {
  foreignKey: "walletTransactionId",
  onDelete: "SET NULL",
  as: "walletTransaction",
});

export default CouponRedemption;

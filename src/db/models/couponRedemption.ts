import {
  CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Coupon from "./coupon";
import Customer from "./customer";
import Card from "./card";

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
  declare createdAt: CreationOptional<Date>;
}

CouponRedemption.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tenantId: { type: DataTypes.UUID, allowNull: false, references: { model: Tenant, key: "id" } },
    couponId: { type: DataTypes.UUID, allowNull: false, references: { model: Coupon, key: "id" } },
    customerId: { type: DataTypes.UUID, allowNull: false, references: { model: Customer, key: "id" } },
    cardId: { type: DataTypes.UUID, allowNull: true, references: { model: Card, key: "id" } },
    referenceId: { type: DataTypes.STRING(255), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "coupon_redemptions", sequelize, underscored: true, timestamps: false },
);

Tenant.hasMany(CouponRedemption, { foreignKey: "tenantId", onDelete: "RESTRICT" });
CouponRedemption.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Coupon.hasMany(CouponRedemption, { foreignKey: "couponId", onDelete: "RESTRICT" });
CouponRedemption.belongsTo(Coupon, { foreignKey: "couponId", onDelete: "RESTRICT" });
Customer.hasMany(CouponRedemption, { foreignKey: "customerId", onDelete: "RESTRICT" });
CouponRedemption.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });
Card.hasMany(CouponRedemption, { foreignKey: "cardId", onDelete: "SET NULL" });
CouponRedemption.belongsTo(Card, { foreignKey: "cardId", onDelete: "SET NULL" });

export default CouponRedemption;
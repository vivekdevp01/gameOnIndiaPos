// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import User from "./user";

// class Coupon extends Model<
//   InferAttributes<Coupon>,
//   InferCreationAttributes<Coupon>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare code: string;
//   declare type: "percent" | "flat";
//   declare value: string;
//   declare minAmount: CreationOptional<string>;
//   declare maxDiscount: string | null;
//   declare appliesTo: CreationOptional<
//     "all" | "recharge" | "package" | "deposit"
//   >;
//   declare validFrom: Date | null;
//   declare validTo: Date | null;
//   declare usageLimit: CreationOptional<number>;
//   declare perCustomerLimit: CreationOptional<number>;
//   declare usedCount: CreationOptional<number>;
//   declare description: string | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare createdBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Coupon.init(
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
//     code: { type: DataTypes.STRING(50), allowNull: false },
//     type: { type: DataTypes.ENUM("percent", "flat"), allowNull: false },
//     value: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     minAmount: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     maxDiscount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     appliesTo: {
//       type: DataTypes.ENUM("all", "recharge", "package", "deposit"),
//       allowNull: false,
//       defaultValue: "all",
//     },
//     validFrom: { type: DataTypes.DATE, allowNull: true },
//     validTo: { type: DataTypes.DATE, allowNull: true },
//     usageLimit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
//     perCustomerLimit: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     usedCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
//     description: { type: DataTypes.TEXT, allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "coupons", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Coupon, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Coupon.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// User.hasMany(Coupon, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Coupon.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Coupon;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import User from "./user";
// NEW - lets a coupon optionally be scoped to one branch.
import Location from "./location";

class Coupon extends Model<
  InferAttributes<Coupon>,
  InferCreationAttributes<Coupon>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  // NEW - null means "valid at every branch in this tenant" (the only
  // behavior that existed before this field - every pre-existing
  // coupon reads as null after the migration, so nothing already
  // working changes). A real UUID here means "valid only at that one
  // branch".
  declare locationId: string | null;
  declare code: string;
  declare type: "percent" | "flat";
  declare value: string;
  declare minAmount: CreationOptional<string>;
  declare maxDiscount: string | null;
  declare appliesTo: CreationOptional<
    "all" | "recharge" | "package" | "deposit"
  >;
  declare validFrom: Date | null;
  declare validTo: Date | null;
  declare usageLimit: CreationOptional<number>;
  declare perCustomerLimit: CreationOptional<number>;
  declare usedCount: CreationOptional<number>;
  declare description: string | null;
  declare status: CreationOptional<"active" | "inactive">;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Coupon.init(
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
    // NEW - matches the migration's nullable location_id column.
    locationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Location, key: "id" },
    },
    code: { type: DataTypes.STRING(50), allowNull: false },
    type: { type: DataTypes.ENUM("percent", "flat"), allowNull: false },
    value: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    minAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    maxDiscount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    appliesTo: {
      type: DataTypes.ENUM("all", "recharge", "package", "deposit"),
      allowNull: false,
      defaultValue: "all",
    },
    validFrom: { type: DataTypes.DATE, allowNull: true },
    validTo: { type: DataTypes.DATE, allowNull: true },
    usageLimit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    perCustomerLimit: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    usedCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    description: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  { tableName: "coupons", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Coupon, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Coupon.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
User.hasMany(Coupon, { foreignKey: "createdBy", onDelete: "SET NULL" });
Coupon.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});
// NEW - same association shape as Expense/Package's own Location link.
Location.hasMany(Coupon, { foreignKey: "locationId", onDelete: "RESTRICT" });
Coupon.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

export default Coupon;

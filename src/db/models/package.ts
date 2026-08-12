// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class Package extends Model<
//   InferAttributes<Package>,
//   InferCreationAttributes<Package>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare name: string;
//   declare type: "recharge_bonus" | "birthday_party" | "punch_card" | "combo";
//   declare basePrice: string;
//   declare bonusValue: CreationOptional<string>;
//   declare guestCount: number | null;
//   declare validityDays: number | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Package.init(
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
//     name: { type: DataTypes.STRING(150), allowNull: false },
//     type: {
//       type: DataTypes.ENUM(
//         "recharge_bonus",
//         "birthday_party",
//         "punch_card",
//         "combo",
//       ),
//       allowNull: false,
//     },
//     basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     bonusValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     guestCount: { type: DataTypes.INTEGER, allowNull: true },
//     validityDays: { type: DataTypes.INTEGER, allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "packages", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Package, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Package.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// export default Package;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class Package extends Model<
  InferAttributes<Package>,
  InferCreationAttributes<Package>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare name: string;
  declare type:
    | "recharge_bonus"
    | "birthday_party"
    | "punch_card"
    | "combo"
    | "vip"
    | "complimentary"
    | "other";
  declare basePrice: string;
  declare bonusValue: CreationOptional<string>;
  declare guestCount: number | null;
  declare validityDays: number | null;
  declare durationHours: string | null;
  declare validityHours: number | null;
  declare status: CreationOptional<"active" | "inactive">;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Package.init(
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
    name: { type: DataTypes.STRING(150), allowNull: false },
    type: {
      type: DataTypes.ENUM(
        "recharge_bonus",
        "birthday_party",
        "punch_card",
        "combo",
        "vip",
        "complimentary",
        "other",
      ),
      allowNull: false,
    },
    basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    bonusValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    guestCount: { type: DataTypes.INTEGER, allowNull: true },
    validityDays: { type: DataTypes.INTEGER, allowNull: true },
    durationHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    validityHours: { type: DataTypes.INTEGER, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  { tableName: "packages", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Package, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Package.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

export default Package;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";
// // import Location from "./location";
// // import InventoryItem from "./inventoryItem";
// // import User from "./user";

// // class Prize extends Model<
// //   InferAttributes<Prize>,
// //   InferCreationAttributes<Prize>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare inventoryItemId: string | null;
// //   declare name: string;
// //   declare category: CreationOptional<string>;
// //   declare ticketCost: number;
// //   declare stock: CreationOptional<number>;
// //   declare minStock: CreationOptional<number>;
// //   declare createdBy: string | null;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Prize.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Tenant, key: "id" },
// //     },
// //     locationId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Location, key: "id" },
// //     },
// //     inventoryItemId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: InventoryItem, key: "id" },
// //     },
// //     name: { type: DataTypes.STRING(200), allowNull: false },
// //     category: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //       defaultValue: "Toys",
// //     },
// //     ticketCost: { type: DataTypes.INTEGER, allowNull: false },
// //     stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
// //     minStock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
// //     createdBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     deletedAt: { type: DataTypes.DATE, defaultValue: null },
// //   },
// //   { tableName: "prizes", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Prize, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Prize.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Prize, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Prize.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // InventoryItem.hasMany(Prize, {
// //   foreignKey: "inventoryItemId",
// //   onDelete: "SET NULL",
// // });
// // Prize.belongsTo(InventoryItem, {
// //   foreignKey: "inventoryItemId",
// //   onDelete: "SET NULL",
// // });
// // User.hasMany(Prize, { foreignKey: "createdBy", onDelete: "SET NULL" });
// // Prize.belongsTo(User, {
// //   foreignKey: "createdBy",
// //   onDelete: "SET NULL",
// //   as: "creator",
// // });

// // export default Prize;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Location from "./location";
// import InventoryItem from "./inventoryItem";
// import User from "./user";

// class Prize extends Model<
//   InferAttributes<Prize>,
//   InferCreationAttributes<Prize>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare inventoryItemId: string | null;
//   declare name: string;
//   declare category: CreationOptional<string>;
//   declare ticketCost: number;
//   declare stock: CreationOptional<number>;
//   declare minStock: CreationOptional<number>;
//   // NEW (Prize catalog disable/enable) - lets a manager pull a prize
//   // off the redemption counter without deleting it or faking its
//   // stock to 0. See the 20261016103500-add-prize-active migration.
//   declare isActive: CreationOptional<boolean>;
//   declare createdBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Prize.init(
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
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     inventoryItemId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: InventoryItem, key: "id" },
//     },
//     name: { type: DataTypes.STRING(200), allowNull: false },
//     category: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//       defaultValue: "Toys",
//     },
//     ticketCost: { type: DataTypes.INTEGER, allowNull: false },
//     stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
//     minStock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
//     isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "prizes", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Prize, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Prize.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Prize, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Prize.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// InventoryItem.hasMany(Prize, {
//   foreignKey: "inventoryItemId",
//   onDelete: "SET NULL",
// });
// Prize.belongsTo(InventoryItem, {
//   foreignKey: "inventoryItemId",
//   onDelete: "SET NULL",
// });
// User.hasMany(Prize, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Prize.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Prize;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Location from "./location";
// import InventoryItem from "./inventoryItem";
// import User from "./user";

// class Prize extends Model<
//   InferAttributes<Prize>,
//   InferCreationAttributes<Prize>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare inventoryItemId: string | null;
//   declare name: string;
//   declare category: CreationOptional<string>;
//   declare ticketCost: number;
//   declare stock: CreationOptional<number>;
//   declare minStock: CreationOptional<number>;
//   declare createdBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Prize.init(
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
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     inventoryItemId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: InventoryItem, key: "id" },
//     },
//     name: { type: DataTypes.STRING(200), allowNull: false },
//     category: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//       defaultValue: "Toys",
//     },
//     ticketCost: { type: DataTypes.INTEGER, allowNull: false },
//     stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
//     minStock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "prizes", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Prize, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Prize.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Prize, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Prize.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// InventoryItem.hasMany(Prize, {
//   foreignKey: "inventoryItemId",
//   onDelete: "SET NULL",
// });
// Prize.belongsTo(InventoryItem, {
//   foreignKey: "inventoryItemId",
//   onDelete: "SET NULL",
// });
// User.hasMany(Prize, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Prize.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Prize;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Location from "./location";
import InventoryItem from "./inventoryItem";
import User from "./user";

class Prize extends Model<
  InferAttributes<Prize>,
  InferCreationAttributes<Prize>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare inventoryItemId: string | null;
  declare name: string;
  declare category: CreationOptional<string>;
  declare ticketCost: number;
  declare stock: CreationOptional<number>;
  declare minStock: CreationOptional<number>;
  // Optional default cash price for a Direct Sale (NULL = none set).
  declare salePrice: CreationOptional<string | null>;
  // NEW (Prize catalog disable/enable) - lets a manager pull a prize
  // off the redemption counter without deleting it or faking its
  // stock to 0. See the 20261016103500-add-prize-active migration.
  declare isActive: CreationOptional<boolean>;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Prize.init(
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
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    inventoryItemId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: InventoryItem, key: "id" },
    },
    name: { type: DataTypes.STRING(200), allowNull: false },
    category: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "Toys",
    },
    ticketCost: { type: DataTypes.INTEGER, allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    minStock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
    salePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  { tableName: "prizes", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Prize, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Prize.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(Prize, { foreignKey: "locationId", onDelete: "RESTRICT" });
Prize.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
InventoryItem.hasMany(Prize, {
  foreignKey: "inventoryItemId",
  onDelete: "SET NULL",
});
Prize.belongsTo(InventoryItem, {
  foreignKey: "inventoryItemId",
  onDelete: "SET NULL",
});
User.hasMany(Prize, { foreignKey: "createdBy", onDelete: "SET NULL" });
Prize.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});

export default Prize;

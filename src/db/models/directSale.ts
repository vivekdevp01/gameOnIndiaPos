// // src/db/models/directSale.ts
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
// import Customer from "./customer";
// import User from "./user";

// class DirectSale extends Model<
//   InferAttributes<DirectSale>,
//   InferCreationAttributes<DirectSale>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare customerId: string | null;
//   declare totalAmount: string;
//   declare paymentMode: "CASH" | "CARD" | "UPI" | "MIXED";
//   declare cashierId: string;
//   declare receiptNumber: string | null;
//   declare notes: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// DirectSale.init(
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
//     customerId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Customer, key: "id" },
//     },
//     totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     paymentMode: {
//       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
//       allowNull: false,
//     },
//     cashierId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     receiptNumber: { type: DataTypes.STRING(20), allowNull: true },
//     notes: { type: DataTypes.TEXT, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "direct_sales",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//     updatedAt: false,
//   },
// );

// Tenant.hasMany(DirectSale, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// DirectSale.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(DirectSale, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// DirectSale.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// Customer.hasMany(DirectSale, {
//   foreignKey: "customerId",
//   onDelete: "SET NULL",
// });
// DirectSale.belongsTo(Customer, {
//   foreignKey: "customerId",
//   onDelete: "SET NULL",
// });
// User.hasMany(DirectSale, {
//   foreignKey: "cashierId",
//   onDelete: "RESTRICT",
//   as: "directSales",
// });
// DirectSale.belongsTo(User, {
//   foreignKey: "cashierId",
//   onDelete: "RESTRICT",
//   as: "cashier",
// });

// export default DirectSale;

// src/db/models/directSale.ts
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
import Customer from "./customer";
import User from "./user";

class DirectSale extends Model<
  InferAttributes<DirectSale>,
  InferCreationAttributes<DirectSale>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare customerId: string | null;
  declare totalAmount: string;
  declare paymentMode: "CASH" | "CARD" | "UPI" | "MIXED";
  declare cashierId: string;
  declare receiptNumber: string | null;
  declare notes: string | null;
  // Set only when someone corrected the payment mode afterwards.
  declare originalPaymentMode: CreationOptional<string | null>;
  declare paymentModeEditedBy: CreationOptional<string | null>;
  declare paymentModeEditedAt: CreationOptional<Date | null>;
  declare paymentModeEditReason: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
}

DirectSale.init(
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
    customerId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Customer, key: "id" },
    },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    paymentMode: {
      type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
      allowNull: false,
    },
    cashierId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    receiptNumber: { type: DataTypes.STRING(20), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    originalPaymentMode: { type: DataTypes.STRING(10), allowNull: true },
    paymentModeEditedBy: { type: DataTypes.UUID, allowNull: true },
    paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
    paymentModeEditReason: { type: DataTypes.STRING(500), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "direct_sales",
    sequelize,
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);

Tenant.hasMany(DirectSale, { foreignKey: "tenantId", onDelete: "RESTRICT" });
DirectSale.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(DirectSale, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
DirectSale.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
Customer.hasMany(DirectSale, {
  foreignKey: "customerId",
  onDelete: "SET NULL",
});
DirectSale.belongsTo(Customer, {
  foreignKey: "customerId",
  onDelete: "SET NULL",
});
User.hasMany(DirectSale, {
  foreignKey: "cashierId",
  onDelete: "RESTRICT",
  as: "directSales",
});
DirectSale.belongsTo(User, {
  foreignKey: "cashierId",
  onDelete: "RESTRICT",
  as: "cashier",
});

export default DirectSale;

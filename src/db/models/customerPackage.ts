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
import Package from "./package";
import Customer from "./customer";
import Card from "./card";
import User from "./user";

class CustomerPackage extends Model<
  InferAttributes<CustomerPackage>,
  InferCreationAttributes<CustomerPackage>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare packageId: string;
  declare customerId: string;
  declare cardId: string | null;
  declare assignedBy: string | null;
  declare amountPaid: string;
  declare bonusCredited: string;
  declare guestCount: number | null;
  declare durationHours: string | null;
  declare expiresAt: Date | null;
  declare sessionExpiresAt: Date | null;
  declare status: CreationOptional<"active" | "expired" | "cancelled">;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CustomerPackage.init(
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
    packageId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Package, key: "id" },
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
    assignedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    amountPaid: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    bonusCredited: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    guestCount: { type: DataTypes.INTEGER, allowNull: true },
    durationHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    sessionExpiresAt: { type: DataTypes.DATE, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "expired", "cancelled"),
      allowNull: false,
      defaultValue: "active",
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "customer_packages",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(CustomerPackage, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
CustomerPackage.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
Location.hasMany(CustomerPackage, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
CustomerPackage.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
Package.hasMany(CustomerPackage, {
  foreignKey: "packageId",
  onDelete: "RESTRICT",
});
CustomerPackage.belongsTo(Package, {
  foreignKey: "packageId",
  onDelete: "RESTRICT",
});
Customer.hasMany(CustomerPackage, {
  foreignKey: "customerId",
  onDelete: "RESTRICT",
});
CustomerPackage.belongsTo(Customer, {
  foreignKey: "customerId",
  onDelete: "RESTRICT",
});
Card.hasMany(CustomerPackage, { foreignKey: "cardId", onDelete: "SET NULL" });
CustomerPackage.belongsTo(Card, { foreignKey: "cardId", onDelete: "SET NULL" });
User.hasMany(CustomerPackage, {
  foreignKey: "assignedBy",
  onDelete: "SET NULL",
});
CustomerPackage.belongsTo(User, {
  foreignKey: "assignedBy",
  onDelete: "SET NULL",
  as: "assigner",
});

// NEW - a party card linking back to the package it was issued for
// (multiple cards can share one customer_package_id - one birthday
// package, many kids' cards). Explicit aliases here (unlike the
// default-alias associations above) to avoid any ambiguity with the
// existing cardId <-> Card relationship also defined in this file.
CustomerPackage.hasMany(Card, {
  foreignKey: "customerPackageId",
  as: "PartyCards",
  onDelete: "SET NULL",
});
Card.belongsTo(CustomerPackage, {
  foreignKey: "customerPackageId",
  as: "SourcePackage",
  onDelete: "SET NULL",
});

export default CustomerPackage;

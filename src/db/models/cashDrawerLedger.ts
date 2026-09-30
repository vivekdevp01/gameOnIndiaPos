import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Location from "./location";
import User from "./user";

export type CashMovementType =
  | "opening_balance"
  | "cash_sale"
  | "cash_sale_reversal"
  | "expense"
  | "expense_reversal"
  | "transfer_out"
  | "transfer_in"
  | "manual_adjustment";

class CashDrawerLedger extends Model<
  InferAttributes<CashDrawerLedger>,
  InferCreationAttributes<CashDrawerLedger>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare entryDate: string;
  declare account: "main" | "petty";
  declare movementType: CashMovementType;
  declare amount: string; // signed - positive=inflow, negative=outflow
  declare balanceAfter: string;
  declare sourceType:
    | "wallet_transaction"
    | "expense"
    | "transfer"
    | "manual"
    | "opening";
  declare sourceId: string | null;
  declare performedBy: string | null;
  declare note: string | null;
  declare createdAt: CreationOptional<Date>;
}

CashDrawerLedger.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    entryDate: { type: DataTypes.DATEONLY, allowNull: false },
    account: { type: DataTypes.ENUM("main", "petty"), allowNull: false },
    movementType: {
      type: DataTypes.ENUM(
        "opening_balance",
        "cash_sale",
        "cash_sale_reversal",
        "expense",
        "expense_reversal",
        "transfer_out",
        "transfer_in",
        "manual_adjustment",
      ),
      allowNull: false,
    },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    balanceAfter: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    sourceType: {
      type: DataTypes.ENUM(
        "wallet_transaction",
        "expense",
        "transfer",
        "manual",
        "opening",
      ),
      allowNull: false,
    },
    sourceId: { type: DataTypes.UUID, allowNull: true },
    performedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    note: { type: DataTypes.STRING(500), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "cash_drawer_ledger",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Location.hasMany(CashDrawerLedger, { foreignKey: "locationId" });
CashDrawerLedger.belongsTo(Location, { foreignKey: "locationId" });
User.hasMany(CashDrawerLedger, { foreignKey: "performedBy" });
CashDrawerLedger.belongsTo(User, {
  foreignKey: "performedBy",
  as: "performer",
});

export default CashDrawerLedger;

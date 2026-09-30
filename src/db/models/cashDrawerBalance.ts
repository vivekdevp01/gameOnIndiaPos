import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Location from "./location";

class CashDrawerBalance extends Model<
  InferAttributes<CashDrawerBalance>,
  InferCreationAttributes<CashDrawerBalance>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare account: "main" | "petty";
  declare currentBalance: string;
  declare updatedAt: CreationOptional<Date>;
}

CashDrawerBalance.init(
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
    account: { type: DataTypes.ENUM("main", "petty"), allowNull: false },
    currentBalance: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "cash_drawer_balances",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Location.hasMany(CashDrawerBalance, { foreignKey: "locationId" });
CashDrawerBalance.belongsTo(Location, { foreignKey: "locationId" });

export default CashDrawerBalance;

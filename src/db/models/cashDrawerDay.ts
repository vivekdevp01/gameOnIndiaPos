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

class CashDrawerDay extends Model<
  InferAttributes<CashDrawerDay>,
  InferCreationAttributes<CashDrawerDay>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare drawerDate: string;
  declare openingMain: string;
  declare openingPetty: string;
  declare status: CreationOptional<"open" | "closed">;
  declare systemClosingMain: string | null;
  declare systemClosingPetty: string | null;
  declare countedMain: string | null;
  declare countedPetty: string | null;
  declare varianceMain: string | null;
  declare variancePetty: string | null;
  declare varianceNote: string | null;
  declare closedBy: string | null;
  declare closedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

CashDrawerDay.init(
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
    drawerDate: { type: DataTypes.DATEONLY, allowNull: false },
    openingMain: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    openingPetty: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM("open", "closed"),
      allowNull: false,
      defaultValue: "open",
    },
    systemClosingMain: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    systemClosingPetty: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    countedMain: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    countedPetty: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    varianceMain: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    variancePetty: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    varianceNote: { type: DataTypes.STRING(500), allowNull: true },
    closedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    closedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "cash_drawer_days",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Location.hasMany(CashDrawerDay, { foreignKey: "locationId" });
CashDrawerDay.belongsTo(Location, { foreignKey: "locationId" });

export default CashDrawerDay;

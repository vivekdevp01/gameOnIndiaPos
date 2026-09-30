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
  // NEW - reopen audit trail. Every reopen is genuinely a real event
  // worth recording (a manager unlocking a day they closed too
  // early), so it's tracked exactly like closing is - who, when, and
  // why. A day can be reopened and re-closed multiple times in
  // principle; these fields always reflect the MOST RECENT reopen
  // only, which is fine since the ledger entries themselves remain
  // the permanent, complete audit trail regardless.
  declare reopenedBy: string | null;
  declare reopenedAt: Date | null;
  declare reopenReason: string | null;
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
    // NEW
    reopenedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    reopenedAt: { type: DataTypes.DATE, allowNull: true },
    reopenReason: { type: DataTypes.STRING(500), allowNull: true },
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
User.hasMany(CashDrawerDay, { foreignKey: "closedBy" });
CashDrawerDay.belongsTo(User, { foreignKey: "closedBy", as: "closer" });
// NEW
User.hasMany(CashDrawerDay, { foreignKey: "reopenedBy" });
CashDrawerDay.belongsTo(User, { foreignKey: "reopenedBy", as: "reopener" });

export default CashDrawerDay;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class AppUpdatePolicy extends Model<
  InferAttributes<AppUpdatePolicy>,
  InferCreationAttributes<AppUpdatePolicy>
> {
  declare id: CreationOptional<string>;
  /** "T:<tenantId>" for a whole company, "L:<locationId>" for one branch. */
  declare scopeKey: string;
  declare tenantId: string;
  declare locationId: string | null;
  declare allowedReleaseId: string | null;
  declare hold: CreationOptional<boolean>;
  declare minRequiredVersion: string | null;
  declare allowDowngrade: CreationOptional<boolean>;
  declare note: string | null;
  declare updatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

AppUpdatePolicy.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    scopeKey: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    allowedReleaseId: { type: DataTypes.UUID, allowNull: true },
    hold: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    minRequiredVersion: { type: DataTypes.STRING(32), allowNull: true },
    allowDowngrade: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    note: { type: DataTypes.STRING(300), allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "app_update_policies",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export const tenantScopeKey = (tenantId: string) => `T:${tenantId}`;
export const locationScopeKey = (locationId: string) => `L:${locationId}`;

export default AppUpdatePolicy;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class AppReleaseAudit extends Model<
  InferAttributes<AppReleaseAudit>,
  InferCreationAttributes<AppReleaseAudit>
> {
  declare id: CreationOptional<string>;
  declare actorId: string | null;
  declare action: string;
  declare releaseId: string | null;
  declare tenantId: string | null;
  declare locationId: string | null;
  declare details: object | null;
  declare createdAt: CreationOptional<Date>;
}

AppReleaseAudit.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    actorId: { type: DataTypes.UUID, allowNull: true },
    action: { type: DataTypes.STRING(40), allowNull: false },
    releaseId: { type: DataTypes.UUID, allowNull: true },
    tenantId: { type: DataTypes.UUID, allowNull: true },
    locationId: { type: DataTypes.UUID, allowNull: true },
    details: { type: DataTypes.JSON, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "app_release_audit",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default AppReleaseAudit;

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

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "export"
  | "permission_change"
  | "settings_change";

class AuditLog extends Model<
  InferAttributes<AuditLog>,
  InferCreationAttributes<AuditLog>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null;
  declare actorId: string | null;
  declare actorName: string | null;
  declare actorRole: string | null;
  declare action: AuditAction;
  declare entityType: string;
  declare entityId: string | null;
  declare summary: string;
  declare meta: Record<string, unknown> | null;
  declare ipAddress: string | null;
  declare createdAt: CreationOptional<Date>;
}

AuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Location, key: "id" },
    },
    actorId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    actorName: { type: DataTypes.STRING(150), allowNull: true },
    actorRole: { type: DataTypes.STRING(50), allowNull: true },
    action: {
      type: DataTypes.ENUM(
        "create",
        "update",
        "delete",
        "export",
        "permission_change",
        "settings_change",
      ),
      allowNull: false,
    },
    entityType: { type: DataTypes.STRING(50), allowNull: false },
    entityId: { type: DataTypes.UUID, allowNull: true },
    summary: { type: DataTypes.STRING(300), allowNull: false },
    meta: { type: DataTypes.JSON, allowNull: true },
    ipAddress: { type: DataTypes.STRING(45), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "audit_logs", sequelize, underscored: true, timestamps: false },
);

Location.hasMany(AuditLog, { foreignKey: "locationId" });
AuditLog.belongsTo(Location, { foreignKey: "locationId" });
User.hasMany(AuditLog, { foreignKey: "actorId" });
AuditLog.belongsTo(User, { foreignKey: "actorId", as: "actor" });

export default AuditLog;

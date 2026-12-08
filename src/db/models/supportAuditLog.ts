import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class SupportAuditLog extends Model<
  InferAttributes<SupportAuditLog>,
  InferCreationAttributes<SupportAuditLog>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare ticketId: CreationOptional<string | null>;
  declare actorType: "support" | "client" | "system";
  declare actorId: CreationOptional<string | null>;
  declare actorName: string;
  declare action: string;
  declare subjectType: CreationOptional<string | null>;
  declare subjectId: CreationOptional<string | null>;
  declare detail: CreationOptional<Record<string, unknown> | null>;
  declare createdAt: CreationOptional<Date>;
}

SupportAuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    ticketId: { type: DataTypes.UUID, allowNull: true },
    actorType: {
      type: DataTypes.ENUM("support", "client", "system"),
      allowNull: false,
    },
    actorId: { type: DataTypes.UUID, allowNull: true },
    actorName: { type: DataTypes.STRING(120), allowNull: false },
    action: { type: DataTypes.STRING(40), allowNull: false },
    subjectType: { type: DataTypes.STRING(20), allowNull: true },
    subjectId: { type: DataTypes.UUID, allowNull: true },
    detail: { type: DataTypes.JSON, allowNull: true },
    createdAt: { type: DataTypes.DATE(3), defaultValue: DataTypes.NOW },
  },
  {
    tableName: "support_audit_log",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default SupportAuditLog;

// db/models/tenantAuditLog.ts
//
// A record of every platform-admin action taken against a tenant -
// suspend, reactivate, plan change, subscription extension, hard
// delete. Nothing here can be retroactively backfilled for actions
// that already happened before this table existed - it only tracks
// what happens from here forward.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class TenantAuditLog extends Model<
  InferAttributes<TenantAuditLog>,
  InferCreationAttributes<TenantAuditLog>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  // e.g. "suspended", "reactivated", "plan_changed", "subscription_extended",
  // "payment_recorded", "updated", "hard_deleted"
  declare action: string;
  declare details: Record<string, any> | null;
  declare performedBy: string | null;
  declare createdAt: CreationOptional<Date>;
}

TenantAuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    action: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    performedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "tenant_audit_logs",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default TenantAuditLog;

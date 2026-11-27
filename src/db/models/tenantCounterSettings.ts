// src/db/models/tenantCounterSettings.ts
//
// Per-company counter (device mapping) switches. No row = everything off.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

export type CounterMode = "off" | "monitor" | "enforce";

class TenantCounterSettings extends Model<
  InferAttributes<TenantCounterSettings>,
  InferCreationAttributes<TenantCounterSettings>
> {
  declare tenantId: string;
  declare deviceMode: CreationOptional<CounterMode>;
  declare enforceFrom: Date | null;
  declare cashierWebLogin: CreationOptional<boolean>;
  declare maxPerBranch: number | null;
  declare maxTotal: number | null;
  declare updatedBy: string | null;
  declare updatedAt: CreationOptional<Date>;
}

TenantCounterSettings.init(
  {
    tenantId: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    deviceMode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "off",
    },
    enforceFrom: { type: DataTypes.DATE, allowNull: true },
    cashierWebLogin: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    maxPerBranch: { type: DataTypes.INTEGER, allowNull: true },
    maxTotal: { type: DataTypes.INTEGER, allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "tenant_counter_settings",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default TenantCounterSettings;

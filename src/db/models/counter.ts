// src/db/models/counter.ts
//
// One registered cashier computer ("counter"). Named "counter" on purpose:
// `Device` in this codebase already means a game READER / machine.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class Counter extends Model<
  InferAttributes<Counter>,
  InferCreationAttributes<Counter>
> {
  declare id: string;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare publicKey: string;
  declare keyThumb: string;
  declare status: CreationOptional<"active" | "revoked">;
  declare hostname: string | null;
  declare osInfo: string | null;
  declare appVersion: string | null;
  declare lastIp: string | null;
  declare lastSeenAt: Date | null;
  declare createdBy: string | null;
  declare approvedVia: CreationOptional<string>;
  declare replacedCounterId: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare revokedAt: Date | null;
  declare revokedBy: string | null;
  declare revokedReason: string | null;
}

Counter.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(80), allowNull: false },
    publicKey: { type: DataTypes.TEXT, allowNull: false },
    keyThumb: { type: DataTypes.CHAR(64), allowNull: false },
    status: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "active",
    },
    hostname: { type: DataTypes.STRING(120), allowNull: true },
    osInfo: { type: DataTypes.STRING(120), allowNull: true },
    appVersion: { type: DataTypes.STRING(30), allowNull: true },
    lastIp: { type: DataTypes.STRING(64), allowNull: true },
    lastSeenAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    approvedVia: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "code",
    },
    replacedCounterId: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    revokedAt: { type: DataTypes.DATE, allowNull: true },
    revokedBy: { type: DataTypes.UUID, allowNull: true },
    revokedReason: { type: DataTypes.STRING(40), allowNull: true },
  },
  { tableName: "counters", sequelize, underscored: true, timestamps: false },
);

export default Counter;

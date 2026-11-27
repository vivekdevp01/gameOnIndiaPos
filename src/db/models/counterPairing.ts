// src/db/models/counterPairing.ts
//
// A short-lived "please activate this computer" request. The computer shows
// `userCode` (QR + typed code); the approver confirms it on the web. Only the
// HASH of the secret `deviceCode` is stored.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

export type PairingStatus = "pending" | "approved" | "denied" | "expired";

class CounterPairing extends Model<
  InferAttributes<CounterPairing>,
  InferCreationAttributes<CounterPairing>
> {
  declare id: string;
  declare deviceCodeHash: string;
  declare userCode: string;
  declare publicKey: string;
  declare keyThumb: string;
  declare matchNumber: number;
  declare hostname: string | null;
  declare osInfo: string | null;
  declare appVersion: string | null;
  declare ip: string | null;
  declare status: CreationOptional<PairingStatus>;
  declare wrongAttempts: CreationOptional<number>;
  declare expiresAt: Date;
  declare counterId: string | null;
  declare approvedBy: string | null;
  declare approvedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

CounterPairing.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    deviceCodeHash: { type: DataTypes.CHAR(64), allowNull: false },
    userCode: { type: DataTypes.CHAR(8), allowNull: false },
    publicKey: { type: DataTypes.TEXT, allowNull: false },
    keyThumb: { type: DataTypes.CHAR(64), allowNull: false },
    matchNumber: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    hostname: { type: DataTypes.STRING(120), allowNull: true },
    osInfo: { type: DataTypes.STRING(120), allowNull: true },
    appVersion: { type: DataTypes.STRING(30), allowNull: true },
    ip: { type: DataTypes.STRING(64), allowNull: true },
    status: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "pending",
    },
    wrongAttempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    counterId: { type: DataTypes.UUID, allowNull: true },
    approvedBy: { type: DataTypes.UUID, allowNull: true },
    approvedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "counter_pairings",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default CounterPairing;

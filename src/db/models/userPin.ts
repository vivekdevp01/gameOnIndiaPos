// src/db/models/userPin.ts
//
// A cashier's 6-digit PIN (never stored as typed - see utils/counterCrypto)
// and its own wrong-PIN lockout state.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class UserPin extends Model<
  InferAttributes<UserPin>,
  InferCreationAttributes<UserPin>
> {
  declare userId: string;
  declare pinHash: string;
  declare setBy: string | null;
  declare setAt: CreationOptional<Date>;
  declare failedCount: CreationOptional<number>;
  declare lockLevel: CreationOptional<number>;
  declare lockedUntil: Date | null;
  declare lastUsedAt: Date | null;
}

UserPin.init(
  {
    userId: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    pinHash: { type: DataTypes.STRING(100), allowNull: false },
    setBy: { type: DataTypes.UUID, allowNull: true },
    setAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    failedCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    lockLevel: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    lockedUntil: { type: DataTypes.DATE, allowNull: true },
    lastUsedAt: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: "user_pins", sequelize, underscored: true, timestamps: false },
);

export default UserPin;

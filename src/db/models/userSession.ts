// src/db/models/userSession.ts
//
// One row per sign-in on one device. `id` is the `sid` inside the JWT.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class UserSession extends Model<
  InferAttributes<UserSession>,
  InferCreationAttributes<UserSession>
> {
  declare id: string;
  declare userId: string;
  declare tenantId: string | null;
  declare roleName: string;
  declare client: CreationOptional<string>;
  declare deviceLabel: string | null;
  declare ipAddress: string | null;
  declare userAgent: string | null;
  declare createdAt: CreationOptional<Date>;
  declare lastSeenAt: CreationOptional<Date>;
  declare expiresAt: Date;
  declare revokedAt: Date | null;
  declare revokedBy: string | null;
  declare revokedReason: string | null;
}

UserSession.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    tenantId: { type: DataTypes.UUID, allowNull: true },
    roleName: { type: DataTypes.STRING(50), allowNull: false },
    client: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "web",
    },
    deviceLabel: { type: DataTypes.STRING(120), allowNull: true },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true },
    userAgent: { type: DataTypes.STRING(500), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    lastSeenAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    revokedAt: { type: DataTypes.DATE, allowNull: true },
    revokedBy: { type: DataTypes.UUID, allowNull: true },
    revokedReason: { type: DataTypes.STRING(40), allowNull: true },
  },
  {
    tableName: "user_sessions",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default UserSession;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

export type LiveStatus =
  | "requested"
  | "approved"
  | "declined"
  | "active"
  | "ended"
  | "expired"
  | "cancelled"
  | "revoked";

class LiveAccessSession extends Model<
  InferAttributes<LiveAccessSession>,
  InferCreationAttributes<LiveAccessSession>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: CreationOptional<string | null>;
  declare ticketId: CreationOptional<string | null>;
  declare targetUserId: CreationOptional<string | null>;
  declare targetClient: CreationOptional<"any" | "web" | "desktop">;
  declare mode: CreationOptional<"view" | "control">;
  declare status: CreationOptional<LiveStatus>;
  declare reason: string;
  declare durationMinutes: CreationOptional<number>;
  declare requestedBy: string;
  declare requestedByName: string;
  declare requestedAt: Date;
  declare requestExpiresAt: Date;
  declare decidedBy: CreationOptional<string | null>;
  declare decidedByName: CreationOptional<string | null>;
  declare decidedAt: CreationOptional<Date | null>;
  declare decisionNote: CreationOptional<string | null>;
  declare approvedUntil: CreationOptional<Date | null>;
  declare startedAt: CreationOptional<Date | null>;
  declare endsAt: CreationOptional<Date | null>;
  declare endedAt: CreationOptional<Date | null>;
  declare endedByName: CreationOptional<string | null>;
  declare endReason: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

LiveAccessSession.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    ticketId: { type: DataTypes.UUID, allowNull: true },
    targetUserId: { type: DataTypes.UUID, allowNull: true },
    targetClient: {
      type: DataTypes.ENUM("any", "web", "desktop"),
      defaultValue: "any",
    },
    mode: { type: DataTypes.ENUM("view", "control"), defaultValue: "view" },
    status: {
      type: DataTypes.ENUM(
        "requested",
        "approved",
        "declined",
        "active",
        "ended",
        "expired",
        "cancelled",
        "revoked",
      ),
      defaultValue: "requested",
    },
    reason: { type: DataTypes.STRING(300), allowNull: false },
    durationMinutes: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 30 },
    requestedBy: { type: DataTypes.UUID, allowNull: false },
    requestedByName: { type: DataTypes.STRING(120), allowNull: false },
    requestedAt: { type: DataTypes.DATE, allowNull: false },
    requestExpiresAt: { type: DataTypes.DATE, allowNull: false },
    decidedBy: { type: DataTypes.UUID, allowNull: true },
    decidedByName: { type: DataTypes.STRING(120), allowNull: true },
    decidedAt: { type: DataTypes.DATE, allowNull: true },
    decisionNote: { type: DataTypes.STRING(300), allowNull: true },
    approvedUntil: { type: DataTypes.DATE, allowNull: true },
    startedAt: { type: DataTypes.DATE, allowNull: true },
    endsAt: { type: DataTypes.DATE, allowNull: true },
    endedAt: { type: DataTypes.DATE, allowNull: true },
    endedByName: { type: DataTypes.STRING(120), allowNull: true },
    endReason: { type: DataTypes.STRING(120), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "live_access_sessions",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default LiveAccessSession;

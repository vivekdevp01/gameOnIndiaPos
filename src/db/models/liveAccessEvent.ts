import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

/** Append-only audit trail. The API never updates or deletes these rows. */
class LiveAccessEvent extends Model<
  InferAttributes<LiveAccessEvent>,
  InferCreationAttributes<LiveAccessEvent>
> {
  declare id: CreationOptional<string>;
  declare sessionId: string;
  declare tenantId: string;
  declare actorType: "support" | "client" | "system";
  declare actorId: string | null;
  declare actorName: string;
  declare event: string;
  declare detail: CreationOptional<Record<string, unknown> | null>;
  declare createdAt: CreationOptional<Date>;
}

LiveAccessEvent.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sessionId: { type: DataTypes.UUID, allowNull: false },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    actorType: {
      type: DataTypes.ENUM("support", "client", "system"),
      allowNull: false,
    },
    actorId: { type: DataTypes.UUID, allowNull: true },
    actorName: { type: DataTypes.STRING(120), allowNull: false },
    event: { type: DataTypes.STRING(40), allowNull: false },
    detail: { type: DataTypes.JSON, allowNull: true },
    createdAt: { type: DataTypes.DATE(3), defaultValue: DataTypes.NOW },
  },
  {
    tableName: "live_access_events",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default LiveAccessEvent;

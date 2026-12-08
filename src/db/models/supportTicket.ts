import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "../../constants/support.constants";

class SupportTicket extends Model<
  InferAttributes<SupportTicket>,
  InferCreationAttributes<SupportTicket>
> {
  declare id: CreationOptional<string>;
  declare ticketNo: CreationOptional<number>;
  declare tenantId: string;
  declare locationId: string | null;
  declare createdBy: string;
  declare createdByName: string;
  declare createdByRole: string;
  declare subject: string;
  declare category: CreationOptional<TicketCategory>;
  declare priority: CreationOptional<TicketPriority>;
  declare status: CreationOptional<TicketStatus>;
  declare assignedTo: CreationOptional<string | null>;
  declare assignedToName: CreationOptional<string | null>;
  declare context: CreationOptional<Record<string, unknown> | null>;
  declare firstResponseAt: CreationOptional<Date | null>;
  declare lastMessageAt: CreationOptional<Date | null>;
  declare lastClientMessageAt: CreationOptional<Date | null>;
  declare lastSupportMessageAt: CreationOptional<Date | null>;
  declare clientLastSeenAt: CreationOptional<Date | null>;
  declare supportLastSeenAt: CreationOptional<Date | null>;
  declare resolvedAt: CreationOptional<Date | null>;
  declare closedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

SupportTicket.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    ticketNo: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      allowNull: false,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: false },
    createdByName: { type: DataTypes.STRING(120), allowNull: false },
    createdByRole: { type: DataTypes.STRING(40), allowNull: false },
    subject: { type: DataTypes.STRING(160), allowNull: false },
    category: {
      type: DataTypes.ENUM("billing", "hardware", "bug", "how_to", "other"),
      defaultValue: "other",
    },
    priority: {
      type: DataTypes.ENUM("low", "normal", "high", "urgent"),
      defaultValue: "normal",
    },
    status: {
      type: DataTypes.ENUM(
        "open",
        "in_progress",
        "waiting_on_client",
        "resolved",
        "closed",
      ),
      defaultValue: "open",
    },
    assignedTo: { type: DataTypes.UUID, allowNull: true },
    assignedToName: { type: DataTypes.STRING(120), allowNull: true },
    context: { type: DataTypes.JSON, allowNull: true },
    firstResponseAt: { type: DataTypes.DATE, allowNull: true },
    lastMessageAt: { type: DataTypes.DATE, allowNull: true },
    lastClientMessageAt: { type: DataTypes.DATE, allowNull: true },
    clientLastSeenAt: { type: DataTypes.DATE(3), allowNull: true },
    supportLastSeenAt: { type: DataTypes.DATE(3), allowNull: true },
    lastSupportMessageAt: { type: DataTypes.DATE, allowNull: true },
    resolvedAt: { type: DataTypes.DATE, allowNull: true },
    closedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "support_tickets",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default SupportTicket;

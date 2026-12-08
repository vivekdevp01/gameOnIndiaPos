import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class SupportTicketMessage extends Model<
  InferAttributes<SupportTicketMessage>,
  InferCreationAttributes<SupportTicketMessage>
> {
  declare id: CreationOptional<string>;
  declare ticketId: string;
  declare tenantId: string;
  declare authorType: "client" | "support" | "system";
  declare authorId: string | null;
  declare authorName: string;
  declare body: string;
  declare isInternal: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
}

SupportTicketMessage.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    ticketId: { type: DataTypes.UUID, allowNull: false },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    authorType: {
      type: DataTypes.ENUM("client", "support", "system"),
      allowNull: false,
    },
    authorId: { type: DataTypes.UUID, allowNull: true },
    authorName: { type: DataTypes.STRING(120), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    isInternal: { type: DataTypes.BOOLEAN, defaultValue: false },
    createdAt: { type: DataTypes.DATE(3), defaultValue: DataTypes.NOW },
  },
  {
    tableName: "support_ticket_messages",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default SupportTicketMessage;

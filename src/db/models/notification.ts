import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class Notification extends Model<
  InferAttributes<Notification>,
  InferCreationAttributes<Notification>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string | null;
  declare userId: string;
  declare eventKey: string;
  declare title: string;
  declare body: string | null;
  declare link: string | null;
  declare entityType: string | null;
  declare entityId: string | null;
  declare isRead: CreationOptional<boolean>;
  declare readAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
}

Notification.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    eventKey: { type: DataTypes.STRING(50), allowNull: false },
    title: { type: DataTypes.STRING(160), allowNull: false },
    body: { type: DataTypes.STRING(400), allowNull: true },
    link: { type: DataTypes.STRING(255), allowNull: true },
    entityType: { type: DataTypes.STRING(30), allowNull: true },
    entityId: { type: DataTypes.UUID, allowNull: true },
    isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
    readAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE(3), defaultValue: DataTypes.NOW },
  },
  {
    tableName: "notifications",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default Notification;

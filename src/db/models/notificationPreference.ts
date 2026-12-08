import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class NotificationPreference extends Model<
  InferAttributes<NotificationPreference>,
  InferCreationAttributes<NotificationPreference>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare eventKey: string;
  declare inApp: CreationOptional<boolean>;
  declare email: CreationOptional<boolean>;
  declare updatedAt: CreationOptional<Date>;
}

NotificationPreference.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: { type: DataTypes.UUID, allowNull: false },
    eventKey: { type: DataTypes.STRING(50), allowNull: false },
    inApp: { type: DataTypes.BOOLEAN, defaultValue: true },
    email: { type: DataTypes.BOOLEAN, defaultValue: true },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "notification_preferences",
    sequelize,
    underscored: true,
    timestamps: true,
    createdAt: false,
  },
);

export default NotificationPreference;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

// NEW (Reader Key Card) - one row per branch. The three secrets are stored
// ENCRYPTED (utils/crypto.util.ts); nothing here is ever returned to a client.
class KeycardSettings extends Model<
  InferAttributes<KeycardSettings>,
  InferCreationAttributes<KeycardSettings>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare wifiSsid: string;
  declare wifiPasswordEnc: string | null;
  declare initPasswordEnc: string;
  declare serverAddress: string;
  declare port: CreationOptional<number>;
  declare configWindowMin: CreationOptional<number>;
  declare signKeyEnc: string | null;
  declare updatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

KeycardSettings.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    wifiSsid: { type: DataTypes.STRING(16), allowNull: false },
    wifiPasswordEnc: { type: DataTypes.TEXT, allowNull: true },
    initPasswordEnc: { type: DataTypes.TEXT, allowNull: false },
    serverAddress: { type: DataTypes.STRING(56), allowNull: false },
    port: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    configWindowMin: {
      type: DataTypes.SMALLINT.UNSIGNED,
      allowNull: false,
      defaultValue: 5,
    },
    signKeyEnc: { type: DataTypes.TEXT, allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "keycard_settings",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default KeycardSettings;

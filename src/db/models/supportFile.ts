import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class SupportFile extends Model<
  InferAttributes<SupportFile>,
  InferCreationAttributes<SupportFile>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare ticketId: string | null;
  declare messageId: CreationOptional<string | null>;
  declare sessionId: CreationOptional<string | null>;
  declare direction: CreationOptional<
    "client_to_support" | "support_to_client"
  >;
  declare storageKey: string;
  declare fileName: string;
  declare mimeType: string;
  declare sizeBytes: number;
  declare isSensitive: CreationOptional<boolean>;
  declare oneTime: CreationOptional<boolean>;
  declare expiresAt: CreationOptional<Date | null>;
  declare revokedAt: CreationOptional<Date | null>;
  declare downloadedAt: CreationOptional<Date | null>;
  declare uploadedBy: string;
  declare uploadedByName: string;
  declare createdAt: CreationOptional<Date>;
}

SupportFile.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    ticketId: { type: DataTypes.UUID, allowNull: true },
    messageId: { type: DataTypes.UUID, allowNull: true },
    sessionId: { type: DataTypes.UUID, allowNull: true },
    direction: {
      type: DataTypes.ENUM("client_to_support", "support_to_client"),
      defaultValue: "client_to_support",
    },
    storageKey: { type: DataTypes.STRING(300), allowNull: false },
    fileName: { type: DataTypes.STRING(200), allowNull: false },
    mimeType: { type: DataTypes.STRING(100), allowNull: false },
    sizeBytes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    isSensitive: { type: DataTypes.BOOLEAN, defaultValue: false },
    oneTime: { type: DataTypes.BOOLEAN, defaultValue: false },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    revokedAt: { type: DataTypes.DATE, allowNull: true },
    downloadedAt: { type: DataTypes.DATE, allowNull: true },
    uploadedBy: { type: DataTypes.UUID, allowNull: false },
    uploadedByName: { type: DataTypes.STRING(120), allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "support_files",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default SupportFile;

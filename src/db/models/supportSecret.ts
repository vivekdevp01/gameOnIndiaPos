import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class SupportSecret extends Model<
  InferAttributes<SupportSecret>,
  InferCreationAttributes<SupportSecret>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare ticketId: string;
  declare direction: "support_to_client" | "client_to_support";
  declare label: string;
  declare ciphertext: CreationOptional<string | null>;
  declare iv: CreationOptional<string | null>;
  declare authTag: CreationOptional<string | null>;
  declare status: CreationOptional<
    "active" | "revealed" | "expired" | "revoked"
  >;
  declare expiresAt: Date;
  declare createdBy: string;
  declare createdByName: string;
  declare revealedAt: CreationOptional<Date | null>;
  declare revealedBy: CreationOptional<string | null>;
  declare revealedByName: CreationOptional<string | null>;
  declare revokedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

SupportSecret.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    ticketId: { type: DataTypes.UUID, allowNull: false },
    direction: {
      type: DataTypes.ENUM("support_to_client", "client_to_support"),
      allowNull: false,
    },
    label: { type: DataTypes.STRING(120), allowNull: false },
    ciphertext: { type: DataTypes.TEXT, allowNull: true },
    iv: { type: DataTypes.STRING(48), allowNull: true },
    authTag: { type: DataTypes.STRING(48), allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "revealed", "expired", "revoked"),
      defaultValue: "active",
    },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    createdBy: { type: DataTypes.UUID, allowNull: false },
    createdByName: { type: DataTypes.STRING(120), allowNull: false },
    revealedAt: { type: DataTypes.DATE, allowNull: true },
    revealedBy: { type: DataTypes.UUID, allowNull: true },
    revealedByName: { type: DataTypes.STRING(120), allowNull: true },
    revokedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { tableName: "support_secrets", sequelize, underscored: true },
);

export default SupportSecret;

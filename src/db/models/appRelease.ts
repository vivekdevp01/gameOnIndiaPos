import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

export type AppReleaseStatus = "draft" | "published" | "deleted";
export type AppReleaseChannel = "stable" | "beta";

class AppRelease extends Model<
  InferAttributes<AppRelease>,
  InferCreationAttributes<AppRelease>
> {
  declare id: CreationOptional<string>;
  declare version: string;
  declare channel: CreationOptional<AppReleaseChannel>;
  declare platform: CreationOptional<string>;
  declare fileName: string;
  declare r2Key: string;
  declare sizeBytes: string | number; // BIGINT comes back as a string
  declare sha512: string;
  declare releaseNotes: string | null;
  declare isDbChange: CreationOptional<boolean>;
  declare hashVerified: CreationOptional<boolean>;
  declare status: CreationOptional<AppReleaseStatus>;
  declare builtAt: Date | null;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare publishedAt: Date | null;
  declare publishedBy: string | null;
  declare deletedAt: Date | null;
  declare deletedBy: string | null;
  declare r2DeletedAt: Date | null;
}

AppRelease.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    version: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    channel: {
      type: DataTypes.ENUM("stable", "beta"),
      allowNull: false,
      defaultValue: "stable",
    },
    platform: {
      type: DataTypes.STRING(16),
      allowNull: false,
      defaultValue: "win",
    },
    fileName: { type: DataTypes.STRING(200), allowNull: false },
    r2Key: { type: DataTypes.STRING(400), allowNull: false },
    sizeBytes: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    sha512: { type: DataTypes.STRING(128), allowNull: false },
    releaseNotes: { type: DataTypes.TEXT, allowNull: true },
    isDbChange: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    hashVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    status: {
      type: DataTypes.ENUM("draft", "published", "deleted"),
      allowNull: false,
      defaultValue: "draft",
    },
    builtAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    publishedAt: { type: DataTypes.DATE, allowNull: true },
    publishedBy: { type: DataTypes.UUID, allowNull: true },
    deletedAt: { type: DataTypes.DATE, allowNull: true },
    deletedBy: { type: DataTypes.UUID, allowNull: true },
    r2DeletedAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: "app_releases",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default AppRelease;

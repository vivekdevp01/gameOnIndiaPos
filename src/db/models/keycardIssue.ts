import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

export type KeycardIssueStatus =
  | "planned"
  | "data_verified"
  | "written"
  | "failed"
  | "erased"
  | "lost"
  | "replaced";

// NEW (Reader Key Card) - one row per card made. Holds a SHA-256 fingerprint
// of the ciphertext only; never the card data, never any key.
class KeycardIssue extends Model<
  InferAttributes<KeycardIssue>,
  InferCreationAttributes<KeycardIssue>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare cardUid: string;
  declare status: CreationOptional<KeycardIssueStatus>;
  declare cardState: CreationOptional<"blank" | "issued">;
  declare configFingerprint: string;
  declare keySet: CreationOptional<string>;
  declare issuedBy: string;
  declare issuedByName: string | null;
  declare note: string | null;
  declare failureReason: string | null;
  declare verifiedAt: Date | null;
  declare writtenAt: Date | null;
  declare erasedAt: Date | null;
  declare lostAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

KeycardIssue.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    cardUid: { type: DataTypes.STRING(20), allowNull: false },
    status: {
      type: DataTypes.ENUM(
        "planned",
        "data_verified",
        "written",
        "failed",
        "erased",
        "lost",
        "replaced",
      ),
      allowNull: false,
      defaultValue: "planned",
    },
    cardState: {
      type: DataTypes.ENUM("blank", "issued"),
      allowNull: false,
      defaultValue: "blank",
    },
    configFingerprint: { type: DataTypes.CHAR(64), allowNull: false },
    keySet: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "production",
    },
    issuedBy: { type: DataTypes.UUID, allowNull: false },
    issuedByName: { type: DataTypes.STRING(150), allowNull: true },
    note: { type: DataTypes.STRING(255), allowNull: true },
    failureReason: { type: DataTypes.STRING(255), allowNull: true },
    verifiedAt: { type: DataTypes.DATE, allowNull: true },
    writtenAt: { type: DataTypes.DATE, allowNull: true },
    erasedAt: { type: DataTypes.DATE, allowNull: true },
    lostAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "keycard_issues",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default KeycardIssue;

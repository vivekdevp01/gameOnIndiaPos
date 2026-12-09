import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

/** One row per conversion - the proof record. `parts` is JSON text: what was taken from where, at which rate. */
class CardConversion extends Model<
  InferAttributes<CardConversion>,
  InferCreationAttributes<CardConversion>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare cardId: string;
  declare customerId: string | null;
  declare conversionNumber: string;
  declare clientRequestId: string | null;
  declare toBucket: "ticket" | "bonus" | "main";
  declare totalTo: string;
  declare parts: string;
  declare walletTransactionId: string | null;
  declare performedBy: string | null;
  declare businessDate: string;
  declare reversedAt: Date | null;
  declare reversedBy: string | null;
  declare reversalReason: string | null;
  declare createdAt: CreationOptional<Date>;
}

CardConversion.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    cardId: { type: DataTypes.UUID, allowNull: false },
    customerId: { type: DataTypes.UUID, allowNull: true },
    conversionNumber: { type: DataTypes.STRING(30), allowNull: false },
    clientRequestId: { type: DataTypes.STRING(64), allowNull: true },
    toBucket: {
      type: DataTypes.ENUM("ticket", "bonus", "main"),
      allowNull: false,
    },
    totalTo: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    parts: { type: DataTypes.TEXT, allowNull: false },
    walletTransactionId: { type: DataTypes.UUID, allowNull: true },
    performedBy: { type: DataTypes.UUID, allowNull: true },
    businessDate: { type: DataTypes.DATEONLY, allowNull: false },
    reversedAt: { type: DataTypes.DATE, allowNull: true },
    reversedBy: { type: DataTypes.UUID, allowNull: true },
    reversalReason: { type: DataTypes.STRING(300), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_conversions",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default CardConversion;

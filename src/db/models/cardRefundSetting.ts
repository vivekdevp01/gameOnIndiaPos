import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

/** Optional refund limit. scope_key = "TENANT" (default for everyone) or a location id (that branch only). */
class CardRefundSetting extends Model<
  InferAttributes<CardRefundSetting>,
  InferCreationAttributes<CardRefundSetting>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare scopeKey: string;
  declare locationId: string | null;
  declare maxRefundAmount: string | null;
  declare updatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CardRefundSetting.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    scopeKey: { type: DataTypes.STRING(40), allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    maxRefundAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_refund_settings",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default CardRefundSetting;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

export type ConvBucket = "ticket" | "bonus" | "main";

/**
 * One conversion direction's rate: "fromUnits of fromBucket = toUnits of toBucket".
 * scope_key = "TENANT" (the default every branch uses) or a location id
 * (that branch's own override - only a user with the configure permission can create one).
 */
class ConversionRate extends Model<
  InferAttributes<ConversionRate>,
  InferCreationAttributes<ConversionRate>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare scopeKey: string;
  declare locationId: string | null;
  declare fromBucket: ConvBucket;
  declare toBucket: ConvBucket;
  declare fromUnits: string;
  declare toUnits: string;
  declare isEnabled: CreationOptional<boolean>;
  declare minFrom: CreationOptional<string>;
  declare maxFromPerTxn: string | null;
  declare maxFromPerCardDay: string | null;
  declare updatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ConversionRate.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    scopeKey: { type: DataTypes.STRING(40), allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: true },
    fromBucket: {
      type: DataTypes.ENUM("ticket", "bonus", "main"),
      allowNull: false,
    },
    toBucket: {
      type: DataTypes.ENUM("ticket", "bonus", "main"),
      allowNull: false,
    },
    fromUnits: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    toUnits: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    isEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    minFrom: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
    },
    maxFromPerTxn: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    maxFromPerCardDay: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "conversion_rates",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default ConversionRate;

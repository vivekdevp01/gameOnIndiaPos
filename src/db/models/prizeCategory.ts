// A prize category created on its own (before any prize uses it), so the
// owner can set up "Toys / Snacks / Electronics" once from the Redemption
// screen. Prizes still store the category as text; this table only makes the
// name exist even when no prize uses it yet.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class PrizeCategory extends Model<
  InferAttributes<PrizeCategory>,
  InferCreationAttributes<PrizeCategory>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare name: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PrizeCategory.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "prize_categories",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default PrizeCategory;

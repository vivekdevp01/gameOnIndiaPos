import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Redemption from "./redemption";
import Prize from "./prize";

class RedemptionItem extends Model<
  InferAttributes<RedemptionItem>,
  InferCreationAttributes<RedemptionItem>
> {
  declare id: CreationOptional<string>;
  declare redemptionId: string;
  declare prizeId: string;
  declare prizeName: string; // snapshotted - stays accurate even if the prize is later renamed/deleted
  declare qty: number;
  declare ticketCost: number; // snapshotted - stays accurate even if the prize's price later changes
}

RedemptionItem.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    redemptionId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Redemption, key: "id" },
    },
    prizeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Prize, key: "id" },
    },
    prizeName: { type: DataTypes.STRING(200), allowNull: false },
    qty: { type: DataTypes.INTEGER, allowNull: false },
    ticketCost: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    tableName: "redemption_items",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Redemption.hasMany(RedemptionItem, {
  foreignKey: "redemptionId",
  onDelete: "RESTRICT",
});
RedemptionItem.belongsTo(Redemption, {
  foreignKey: "redemptionId",
  onDelete: "RESTRICT",
});
Prize.hasMany(RedemptionItem, { foreignKey: "prizeId", onDelete: "RESTRICT" });
RedemptionItem.belongsTo(Prize, {
  foreignKey: "prizeId",
  onDelete: "RESTRICT",
});

export default RedemptionItem;

// src/db/models/cardCategory.ts
//
// The category list itself - dynamic per tenant, not a hardcoded
// enum. recharge_min/max is the optional amount-range used by the
// auto-assign-by-recharge-amount resolution step; fallback_priority
// is an ordered list of OTHER category ids to offer when this
// category's own stock (card_category_stock) is at 0 - deliberately
// stored here rather than computed, since it's a business decision
// ("if Gold is out, try Silver, then Bronze") a tenant sets once per
// category, not something derivable from the data itself.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class CardCategory extends Model<
  InferAttributes<CardCategory>,
  InferCreationAttributes<CardCategory>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare name: string;
  declare rechargeMin: string | null;
  declare rechargeMax: string | null;
  // Ordered array of OTHER card_categories ids, e.g.
  // ["<silverId>", "<bronzeId>"] - tried in order when this
  // category's own stock is 0. null/empty means no configured
  // fallback - the cashier just sees a stock-sorted manual pick.
  declare fallbackPriority: string[] | null;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CardCategory.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Tenant, key: "id" },
    },
    name: { type: DataTypes.STRING(100), allowNull: false },
    rechargeMin: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    rechargeMax: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    fallbackPriority: { type: DataTypes.JSON, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_categories",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(CardCategory, { foreignKey: "tenantId", onDelete: "RESTRICT" });
CardCategory.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

export default CardCategory;

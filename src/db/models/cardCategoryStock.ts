// src/db/models/cardCategoryStock.ts
//
// The ONLY place a card-category stock NUMBER is stored - one row
// per (tenant, location, category), enforced by the migration's
// unique index. Deliberately NOT a count of "how many issued" (that
// is always derived live from cards.categoryId + cards.status at
// query time, in cardCategory.service.ts) - this row is purely "how
// many physical, pre-printed cards of this category are sitting
// unissued at this branch right now."
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Location from "./location";
import CardCategory from "./cardCategory";

class CardCategoryStock extends Model<
  InferAttributes<CardCategoryStock>,
  InferCreationAttributes<CardCategoryStock>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare categoryId: string;
  declare stockQty: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CardCategoryStock.init(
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
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: CardCategory, key: "id" },
    },
    stockQty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_category_stock",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(CardCategoryStock, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
CardCategoryStock.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(CardCategoryStock, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
CardCategoryStock.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

CardCategory.hasMany(CardCategoryStock, {
  foreignKey: "categoryId",
  onDelete: "RESTRICT",
});
CardCategoryStock.belongsTo(CardCategory, {
  foreignKey: "categoryId",
  onDelete: "RESTRICT",
});

export default CardCategoryStock;

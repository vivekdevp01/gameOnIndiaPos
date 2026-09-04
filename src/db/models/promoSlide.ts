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
import User from "./user";

class PromoSlide extends Model<
  InferAttributes<PromoSlide>,
  InferCreationAttributes<PromoSlide>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string | null;
  declare title: string;
  declare subtitle: string | null;
  declare imageUrl: string;
  declare displayOrder: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PromoSlide.init(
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
      allowNull: true,
      references: { model: Location, key: "id" },
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    subtitle: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "promo_slides",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(PromoSlide, { foreignKey: "tenantId", onDelete: "RESTRICT" });
PromoSlide.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Location.hasMany(PromoSlide, { foreignKey: "locationId", onDelete: "RESTRICT" });
PromoSlide.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

User.hasMany(PromoSlide, { foreignKey: "createdBy", onDelete: "SET NULL" });
PromoSlide.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});

export default PromoSlide;
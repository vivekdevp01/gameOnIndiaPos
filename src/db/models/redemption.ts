import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Card from "./card";
import Location from "./location";
import User from "./user";

class Redemption extends Model<
  InferAttributes<Redemption>,
  InferCreationAttributes<Redemption>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare cardId: string;
  declare locationId: string | null;
  declare totalTickets: number;
  declare operatorId: string | null;
  declare createdAt: CreationOptional<Date>;
}

Redemption.init(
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
    cardId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Card, key: "id" },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Location, key: "id" },
    },
    totalTickets: { type: DataTypes.INTEGER, allowNull: false },
    operatorId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "redemptions", sequelize, underscored: true, timestamps: false },
);

Tenant.hasMany(Redemption, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Redemption.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Card.hasMany(Redemption, { foreignKey: "cardId", onDelete: "RESTRICT" });
Redemption.belongsTo(Card, { foreignKey: "cardId", onDelete: "RESTRICT" });
Location.hasMany(Redemption, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
Redemption.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
User.hasMany(Redemption, { foreignKey: "operatorId", onDelete: "SET NULL" });
Redemption.belongsTo(User, {
  foreignKey: "operatorId",
  onDelete: "SET NULL",
  as: "operator",
});

export default Redemption;

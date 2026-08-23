// src/db/models/partyRoom.ts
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

class PartyRoom extends Model<
  InferAttributes<PartyRoom>,
  InferCreationAttributes<PartyRoom>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare capacity: number;
  declare status: CreationOptional<"active" | "inactive">;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PartyRoom.init(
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
    name: { type: DataTypes.STRING(100), allowNull: false },
    capacity: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "party_rooms",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(PartyRoom, { foreignKey: "tenantId", onDelete: "RESTRICT" });
PartyRoom.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Location.hasMany(PartyRoom, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
PartyRoom.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

export default PartyRoom;

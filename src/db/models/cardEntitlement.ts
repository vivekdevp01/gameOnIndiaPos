// src/db/models/cardGameEntitlement.ts
//
// The "which games can this card play" list. One row per allowed
// device on a card - a party card with 3 games is just 3 rows here,
// all sharing the same cardId, one deviceId each. deviceId: null
// means "every device is allowed" - used by master/technician cards,
// which never carry a device-specific row at all.
//
// isActive: false marks a row as history from a PREVIOUS party,
// kept forever rather than deleted, so a party card's full usage
// history across every past party is still queryable. Resetting a
// party card for a new party deactivates its old rows and inserts
// fresh ones - the physical card (and its rfidUid) never changes.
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
import Device from "./device";

class CardGameEntitlement extends Model<
  InferAttributes<CardGameEntitlement>,
  InferCreationAttributes<CardGameEntitlement>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare cardId: string;
  declare deviceId: string | null;
  declare maxPlays: number | null; // null = unlimited (master/technician/soft_play_exit; a party game CAN also be left unlimited if you want)
  declare playsUsed: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

CardGameEntitlement.init(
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
    deviceId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Device, key: "id" },
    },
    maxPlays: { type: DataTypes.INTEGER, allowNull: true },
    playsUsed: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_game_entitlements",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(CardGameEntitlement, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
CardGameEntitlement.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Card.hasMany(CardGameEntitlement, {
  foreignKey: "cardId",
  as: "GameEntitlements",
  onDelete: "RESTRICT",
});
CardGameEntitlement.belongsTo(Card, {
  foreignKey: "cardId",
  onDelete: "RESTRICT",
});

Device.hasMany(CardGameEntitlement, {
  foreignKey: "deviceId",
  onDelete: "RESTRICT",
});
CardGameEntitlement.belongsTo(Device, {
  foreignKey: "deviceId",
  as: "Device",
  onDelete: "RESTRICT",
});

export default CardGameEntitlement;

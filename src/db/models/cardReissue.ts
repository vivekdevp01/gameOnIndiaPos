import {
  CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Card from "./card";
import Customer from "./customer";
import Location from "./location";
import User from "./user";
import WalletTransaction from "./walletTransaction";

class CardReissue extends Model<
  InferAttributes<CardReissue>,
  InferCreationAttributes<CardReissue>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare oldCardId: string;
  declare newCardId: string;
  declare customerId: string;
  declare locationId: string;
  declare reissuedBy: string;
  declare reason: "lost" | "damaged" | "stolen" | "other";
  declare remarks: string | null;
  declare feeTransactionId: string | null;
  declare mainBalanceCarried: string;
  declare bonusBalanceCarried: string;
  declare ticketBalanceCarried: number;
  declare createdAt: CreationOptional<Date>;
}

CardReissue.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tenantId: { type: DataTypes.UUID, allowNull: false, references: { model: Tenant, key: "id" } },
    oldCardId: { type: DataTypes.UUID, allowNull: false, references: { model: Card, key: "id" } },
    newCardId: { type: DataTypes.UUID, allowNull: false, references: { model: Card, key: "id" } },
    customerId: { type: DataTypes.UUID, allowNull: false, references: { model: Customer, key: "id" } },
    locationId: { type: DataTypes.UUID, allowNull: false, references: { model: Location, key: "id" } },
    reissuedBy: { type: DataTypes.UUID, allowNull: false, references: { model: User, key: "id" } },
    reason: { type: DataTypes.ENUM("lost", "damaged", "stolen", "other"), allowNull: false },
    remarks: { type: DataTypes.TEXT, allowNull: true },
    feeTransactionId: { type: DataTypes.UUID, allowNull: true, references: { model: WalletTransaction, key: "id" } },
    mainBalanceCarried: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    bonusBalanceCarried: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    ticketBalanceCarried: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "card_reissues", sequelize, underscored: true, timestamps: false },
);

Tenant.hasMany(CardReissue, { foreignKey: "tenantId", onDelete: "RESTRICT" });
CardReissue.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Card.hasMany(CardReissue, { foreignKey: "oldCardId", onDelete: "RESTRICT" });
CardReissue.belongsTo(Card, { foreignKey: "oldCardId", onDelete: "RESTRICT", as: "oldCard" });
Card.hasMany(CardReissue, { foreignKey: "newCardId", onDelete: "RESTRICT" });
CardReissue.belongsTo(Card, { foreignKey: "newCardId", onDelete: "RESTRICT", as: "newCard" });
Customer.hasMany(CardReissue, { foreignKey: "customerId", onDelete: "RESTRICT" });
CardReissue.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });
Location.hasMany(CardReissue, { foreignKey: "locationId", onDelete: "RESTRICT" });
CardReissue.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
User.hasMany(CardReissue, { foreignKey: "reissuedBy", onDelete: "RESTRICT" });
CardReissue.belongsTo(User, { foreignKey: "reissuedBy", onDelete: "RESTRICT", as: "processor" });
WalletTransaction.hasOne(CardReissue, { foreignKey: "feeTransactionId", onDelete: "SET NULL" });
CardReissue.belongsTo(WalletTransaction, { foreignKey: "feeTransactionId", onDelete: "SET NULL" });

export default CardReissue;
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Location from "./location";
import User from "./user";

export type HandoverStatus = "pending" | "received" | "cancelled";

class CashHandover extends Model<
  InferAttributes<CashHandover>,
  InferCreationAttributes<CashHandover>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare fromLocationId: string;
  declare toLocationId: string;
  declare amount: string;
  declare status: CreationOptional<HandoverStatus>;
  declare note: string;
  declare createdBy: string;
  declare createdAt: CreationOptional<Date>;
  declare receivedAmount: string | null;
  declare shortfall: string | null;
  declare receiveNote: string | null;
  declare receivedBy: string | null;
  declare receivedAt: Date | null;
  declare cancelReason: string | null;
  declare cancelledBy: string | null;
  declare cancelledAt: Date | null;
  declare idempotencyKey: string | null;
  declare outLedgerId: string | null;
  declare inLedgerId: string | null;
  declare cancelLedgerId: string | null;
}

CashHandover.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    fromLocationId: { type: DataTypes.UUID, allowNull: false },
    toLocationId: { type: DataTypes.UUID, allowNull: false },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    status: {
      type: DataTypes.ENUM("pending", "received", "cancelled"),
      allowNull: false,
      defaultValue: "pending",
    },
    note: { type: DataTypes.STRING(500), allowNull: false },
    createdBy: { type: DataTypes.UUID, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    receivedAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    shortfall: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    receiveNote: { type: DataTypes.STRING(500), allowNull: true },
    receivedBy: { type: DataTypes.UUID, allowNull: true },
    receivedAt: { type: DataTypes.DATE, allowNull: true },
    cancelReason: { type: DataTypes.STRING(500), allowNull: true },
    cancelledBy: { type: DataTypes.UUID, allowNull: true },
    cancelledAt: { type: DataTypes.DATE, allowNull: true },
    idempotencyKey: { type: DataTypes.STRING(64), allowNull: true },
    outLedgerId: { type: DataTypes.UUID, allowNull: true },
    inLedgerId: { type: DataTypes.UUID, allowNull: true },
    cancelLedgerId: { type: DataTypes.UUID, allowNull: true },
  },
  {
    tableName: "cash_handovers",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

CashHandover.belongsTo(Location, {
  foreignKey: "fromLocationId",
  as: "fromLocation",
});
CashHandover.belongsTo(Location, {
  foreignKey: "toLocationId",
  as: "toLocation",
});
CashHandover.belongsTo(User, { foreignKey: "createdBy", as: "creator" });
CashHandover.belongsTo(User, { foreignKey: "receivedBy", as: "receiver" });
CashHandover.belongsTo(User, { foreignKey: "cancelledBy", as: "canceller" });

export default CashHandover;

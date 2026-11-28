import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

// Phase 2 - an extra line on a party bill.
//   kind 'lost_card' : cards not handed back (one row per party, qty x fee)
//   kind 'extra'     : any manual line a manager adds
// A waive never edits `amount`: the waived part sits in `waivedAmount` with a
// reason and who did it, so reports can show exactly what was let go.
class PartyCharge extends Model<
  InferAttributes<PartyCharge>,
  InferCreationAttributes<PartyCharge>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare partyId: string;
  declare kind: "lost_card" | "extra";
  declare label: string;
  declare qty: CreationOptional<number>;
  declare unitAmount: CreationOptional<string>;
  declare amount: string;
  declare waivedAmount: CreationOptional<string>;
  declare waiveReason: string | null;
  declare waivedBy: string | null;
  declare waivedAt: Date | null;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PartyCharge.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    locationId: { type: DataTypes.UUID, allowNull: false },
    partyId: { type: DataTypes.UUID, allowNull: false },
    kind: { type: DataTypes.STRING(20), allowNull: false },
    label: { type: DataTypes.STRING(150), allowNull: false },
    qty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    unitAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    waivedAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    waiveReason: { type: DataTypes.STRING(250), allowNull: true },
    waivedBy: { type: DataTypes.UUID, allowNull: true },
    waivedAt: { type: DataTypes.DATE, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "party_charges",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

export default PartyCharge;

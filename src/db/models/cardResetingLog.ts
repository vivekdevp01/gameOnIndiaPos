// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Card from "./card";
// import Customer from "./customer";
// import User from "./user";

// class CardResetLog extends Model<
//   InferAttributes<CardResetLog>,
//   InferCreationAttributes<CardResetLog>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare cardId: string;
//   declare previousCustomerId: string;
//   declare resetBy: string;
//   // FIXED - "card_recycled_after_reissue" added. This is the reason
//   // recycleLostCard() writes when the customer is still active on a
//   // reissued replacement and only the old, dead card is being wiped -
//   // distinct from the other three reasons, which all mean the
//   // customer relationship itself is over (and is why resetCard also
//   // soft-deletes the customer for those, but not for this one).
//   declare reason:
//     | "customer_relocated"
//     | "card_abandoned"
//     | "customer_lost_card_permanently"
//     | "card_recycled_after_reissue"
//     | "other";
//   declare remarks: string | null;
//   declare mainBalanceAtReset: string;
//   declare bonusBalanceAtReset: string;
//   declare ticketBalanceAtReset: number;
//   declare createdAt: CreationOptional<Date>;
// }

// CardResetLog.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Tenant, key: "id" },
//     },
//     cardId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Card, key: "id" },
//     },
//     previousCustomerId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Customer, key: "id" },
//     },
//     resetBy: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     reason: {
//       type: DataTypes.ENUM(
//         "customer_relocated",
//         "card_abandoned",
//         "customer_lost_card_permanently",
//         "card_recycled_after_reissue",
//         "other",
//       ),
//       allowNull: false,
//     },
//     remarks: { type: DataTypes.TEXT, allowNull: true },
//     mainBalanceAtReset: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     bonusBalanceAtReset: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     ticketBalanceAtReset: { type: DataTypes.INTEGER, allowNull: false },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "card_reset_logs",
//     sequelize,
//     underscored: true,
//     timestamps: false,
//   },
// );

// Tenant.hasMany(CardResetLog, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// CardResetLog.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// Card.hasMany(CardResetLog, { foreignKey: "cardId", onDelete: "RESTRICT" });
// CardResetLog.belongsTo(Card, { foreignKey: "cardId", onDelete: "RESTRICT" });
// Customer.hasMany(CardResetLog, {
//   foreignKey: "previousCustomerId",
//   onDelete: "RESTRICT",
// });
// CardResetLog.belongsTo(Customer, {
//   foreignKey: "previousCustomerId",
//   onDelete: "RESTRICT",
// });
// User.hasMany(CardResetLog, { foreignKey: "resetBy", onDelete: "RESTRICT" });
// CardResetLog.belongsTo(User, {
//   foreignKey: "resetBy",
//   onDelete: "RESTRICT",
//   as: "resetter",
// });

// export default CardResetLog;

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
import Customer from "./customer";
import User from "./user";
import Location from "./location";

class CardResetLog extends Model<
  InferAttributes<CardResetLog>,
  InferCreationAttributes<CardResetLog>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare cardId: string;
  declare previousCustomerId: string;
  declare resetBy: string;
  // NEW (multi-branch) - the branch where this reset was actually
  // performed, as distinct from the card's own home branch
  // (card.issuedLocationId). Nullable because rows written before
  // this column existed have no way to know this retroactively - a
  // null here just means "unknown, predates this field," not "head
  // office." See card.service.ts's getCardResetHistory for how this
  // is used.
  declare locationId: CreationOptional<string | null>;
  // FIXED - "card_recycled_after_reissue" added. This is the reason
  // recycleLostCard() writes when the customer is still active on a
  // reissued replacement and only the old, dead card is being wiped -
  // distinct from the other three reasons, which all mean the
  // customer relationship itself is over (and is why resetCard also
  // soft-deletes the customer for those, but not for this one).
  declare reason:
    | "customer_relocated"
    | "card_abandoned"
    | "customer_lost_card_permanently"
    | "card_recycled_after_reissue"
    | "other";
  declare remarks: string | null;
  declare mainBalanceAtReset: string;
  declare bonusBalanceAtReset: string;
  declare ticketBalanceAtReset: number;
  declare createdAt: CreationOptional<Date>;
}

CardResetLog.init(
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
    previousCustomerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Customer, key: "id" },
    },
    resetBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    // NEW (multi-branch)
    locationId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Location, key: "id" },
    },
    reason: {
      type: DataTypes.ENUM(
        "customer_relocated",
        "card_abandoned",
        "customer_lost_card_permanently",
        "card_recycled_after_reissue",
        "other",
      ),
      allowNull: false,
    },
    remarks: { type: DataTypes.TEXT, allowNull: true },
    mainBalanceAtReset: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    bonusBalanceAtReset: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    ticketBalanceAtReset: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "card_reset_logs",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(CardResetLog, { foreignKey: "tenantId", onDelete: "RESTRICT" });
CardResetLog.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
Card.hasMany(CardResetLog, { foreignKey: "cardId", onDelete: "RESTRICT" });
CardResetLog.belongsTo(Card, { foreignKey: "cardId", onDelete: "RESTRICT" });
Customer.hasMany(CardResetLog, {
  foreignKey: "previousCustomerId",
  onDelete: "RESTRICT",
});
CardResetLog.belongsTo(Customer, {
  foreignKey: "previousCustomerId",
  onDelete: "RESTRICT",
});
User.hasMany(CardResetLog, { foreignKey: "resetBy", onDelete: "RESTRICT" });
CardResetLog.belongsTo(User, {
  foreignKey: "resetBy",
  onDelete: "RESTRICT",
  as: "resetter",
});
// NEW (multi-branch)
Location.hasMany(CardResetLog, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
CardResetLog.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

export default CardResetLog;

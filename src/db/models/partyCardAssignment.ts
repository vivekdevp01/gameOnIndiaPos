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
// import Location from "./location";
// import User from "./user";

// // A permanent, append-only record of "this card was assigned to this
// // party, with this label, on this date" - written once per party
// // card issue and once per reset-for-new-party, NEVER deleted
// // afterward. A mistaken entry (a double-tap, a wrong count) gets
// // voided instead - isVoided flips true, the row itself stays intact
// // for audit - matching how wallet_transactions.isReversed already
// // works in this codebase.
// class PartyCardAssignment extends Model<
//   InferAttributes<PartyCardAssignment>,
//   InferCreationAttributes<PartyCardAssignment>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare cardId: string;
//   declare rfidUid: string;
//   declare partyLabel: string | null;
//   declare locationId: string;
//   declare assignedBy: string | null;
//   declare expiresAt: Date | null;
//   declare isVoided: CreationOptional<boolean>;
//   declare voidedAt: Date | null;
//   declare voidedBy: string | null;
//   declare voidReason: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// PartyCardAssignment.init(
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
//     rfidUid: { type: DataTypes.STRING(100), allowNull: false },
//     partyLabel: { type: DataTypes.STRING(200), allowNull: true },
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     assignedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     expiresAt: { type: DataTypes.DATE, allowNull: true },
//     isVoided: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     voidedAt: { type: DataTypes.DATE, allowNull: true },
//     voidedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     voidReason: { type: DataTypes.STRING(300), allowNull: true },
//     createdAt: {
//       type: DataTypes.DATE,
//       allowNull: false,
//       defaultValue: DataTypes.NOW,
//     },
//   },
//   {
//     tableName: "party_card_assignments",
//     sequelize,
//     underscored: true,
//     timestamps: false,
//   },
// );

// Tenant.hasMany(PartyCardAssignment, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// PartyCardAssignment.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// Card.hasMany(PartyCardAssignment, {
//   foreignKey: "cardId",
//   onDelete: "RESTRICT",
// });
// PartyCardAssignment.belongsTo(Card, {
//   foreignKey: "cardId",
//   onDelete: "RESTRICT",
// });
// Location.hasMany(PartyCardAssignment, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// PartyCardAssignment.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// User.hasMany(PartyCardAssignment, {
//   foreignKey: "assignedBy",
//   onDelete: "SET NULL",
// });
// PartyCardAssignment.belongsTo(User, {
//   foreignKey: "assignedBy",
//   onDelete: "SET NULL",
//   as: "assigner",
// });
// User.hasMany(PartyCardAssignment, {
//   foreignKey: "voidedBy",
//   onDelete: "SET NULL",
// });
// PartyCardAssignment.belongsTo(User, {
//   foreignKey: "voidedBy",
//   onDelete: "SET NULL",
//   as: "voider",
// });

// export default PartyCardAssignment;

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

// A permanent, append-only record of "this card was assigned to this
// party, with this label, on this date" - written once per party
// card issue and once per reset-for-new-party, NEVER deleted
// afterward. A mistaken entry (a double-tap, a wrong count) gets
// voided instead - isVoided flips true, the row itself stays intact
// for audit - matching how wallet_transactions.isReversed already
// works in this codebase.
class PartyCardAssignment extends Model<
  InferAttributes<PartyCardAssignment>,
  InferCreationAttributes<PartyCardAssignment>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare cardId: string;
  // NEW (Phase C) - which formal Party record this assignment belongs
  // to, if any. Nullable - every pre-existing row, and any future
  // ad-hoc assignment made without going through party.service.ts,
  // simply has NULL here. Association defined on party.ts (same
  // pattern as card.ts's own partyId).
  declare partyId: string | null;
  declare rfidUid: string;
  declare partyLabel: string | null;
  declare locationId: string;
  declare assignedBy: string | null;
  declare expiresAt: Date | null;
  declare isVoided: CreationOptional<boolean>;
  declare voidedAt: Date | null;
  declare voidedBy: string | null;
  declare voidReason: string | null;
  declare createdAt: CreationOptional<Date>;
}

PartyCardAssignment.init(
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
    partyId: { type: DataTypes.UUID, allowNull: true },
    rfidUid: { type: DataTypes.STRING(100), allowNull: false },
    partyLabel: { type: DataTypes.STRING(200), allowNull: true },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    assignedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    expiresAt: { type: DataTypes.DATE, allowNull: true },
    isVoided: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    voidedAt: { type: DataTypes.DATE, allowNull: true },
    voidedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    voidReason: { type: DataTypes.STRING(300), allowNull: true },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "party_card_assignments",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(PartyCardAssignment, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
PartyCardAssignment.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
Card.hasMany(PartyCardAssignment, {
  foreignKey: "cardId",
  onDelete: "RESTRICT",
});
PartyCardAssignment.belongsTo(Card, {
  foreignKey: "cardId",
  onDelete: "RESTRICT",
});
Location.hasMany(PartyCardAssignment, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
PartyCardAssignment.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
User.hasMany(PartyCardAssignment, {
  foreignKey: "assignedBy",
  onDelete: "SET NULL",
});
PartyCardAssignment.belongsTo(User, {
  foreignKey: "assignedBy",
  onDelete: "SET NULL",
  as: "assigner",
});
User.hasMany(PartyCardAssignment, {
  foreignKey: "voidedBy",
  onDelete: "SET NULL",
});
PartyCardAssignment.belongsTo(User, {
  foreignKey: "voidedBy",
  onDelete: "SET NULL",
  as: "voider",
});

export default PartyCardAssignment;

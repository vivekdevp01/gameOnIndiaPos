// // // src/db/models/party.ts
// // //
// // // A party (birthday, anniversary, corporate event, reunion, get-
// // // together, or anything else - NOT limited to birthdays) as one
// // // formal record: which booking/package it belongs to, how many cards
// // // were issued, the list price, any manual discount (with a mandatory
// // // reason), what was actually charged, and the game/soft-play settings
// // // every card in it shares. See card.ts's partyId and
// // // partyCardAssignment.ts's partyId for how individual physical cards
// // // link back to this.
// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";
// // import Location from "./location";
// // import Booking from "./booking";
// // import Package from "./package";
// // import CustomerPackage from "./customerPackage";
// // import User from "./user";
// // import Card from "./card";
// // import PartyCardAssignment from "./partyCardAssignment";

// // class Party extends Model<
// //   InferAttributes<Party>,
// //   InferCreationAttributes<Party>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare bookingId: string | null;
// //   declare packageId: string | null;
// //   declare customerPackageId: string | null;
// //   declare label: string;
// //   declare category: CreationOptional<
// //     | "birthday_party"
// //     | "anniversary"
// //     | "corporate_event"
// //     | "reunion"
// //     | "get_together"
// //     | "other"
// //   >;
// //   declare cardCount: number;
// //   declare unitPrice: string;
// //   declare listTotal: string;
// //   declare discountAmount: CreationOptional<string>;
// //   declare discountReason: string | null;
// //   declare finalTotal: string;
// //   declare softPlayMinutes: number | null;
// //   declare gameEntitlements:
// //     | { deviceId: string | null; maxPlays?: number }[]
// //     | null;
// //   declare status: CreationOptional<"active" | "voided">;
// //   declare createdBy: string;
// //   declare voidedAt: Date | null;
// //   declare voidedBy: string | null;
// //   declare voidReason: string | null;
// //   declare createdAt: CreationOptional<Date>;
// // }

// // Party.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Tenant, key: "id" },
// //     },
// //     locationId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Location, key: "id" },
// //     },
// //     bookingId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: Booking, key: "id" },
// //     },
// //     packageId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: Package, key: "id" },
// //     },
// //     customerPackageId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: CustomerPackage, key: "id" },
// //     },
// //     label: { type: DataTypes.STRING(100), allowNull: false },
// //     category: {
// //       type: DataTypes.ENUM(
// //         "birthday_party",
// //         "anniversary",
// //         "corporate_event",
// //         "reunion",
// //         "get_together",
// //         "other",
// //       ),
// //       allowNull: false,
// //       defaultValue: "other",
// //     },
// //     cardCount: { type: DataTypes.INTEGER, allowNull: false },
// //     unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     listTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     discountAmount: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     discountReason: { type: DataTypes.TEXT, allowNull: true },
// //     finalTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     softPlayMinutes: { type: DataTypes.INTEGER, allowNull: true },
// //     gameEntitlements: { type: DataTypes.JSON, allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "voided"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     createdBy: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: User, key: "id" },
// //     },
// //     voidedAt: { type: DataTypes.DATE, allowNull: true },
// //     voidedBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     voidReason: { type: DataTypes.STRING(300), allowNull: true },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "parties", sequelize, underscored: true, timestamps: false },
// // );

// // Tenant.hasMany(Party, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Party.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Party, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Party.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Booking.hasMany(Party, { foreignKey: "bookingId", onDelete: "SET NULL" });
// // Party.belongsTo(Booking, { foreignKey: "bookingId", onDelete: "SET NULL" });
// // Package.hasMany(Party, { foreignKey: "packageId", onDelete: "SET NULL" });
// // Party.belongsTo(Package, { foreignKey: "packageId", onDelete: "SET NULL" });
// // CustomerPackage.hasMany(Party, {
// //   foreignKey: "customerPackageId",
// //   onDelete: "SET NULL",
// // });
// // Party.belongsTo(CustomerPackage, {
// //   foreignKey: "customerPackageId",
// //   onDelete: "SET NULL",
// // });
// // User.hasMany(Party, {
// //   foreignKey: "createdBy",
// //   onDelete: "RESTRICT",
// //   as: "createdParties",
// // });
// // Party.belongsTo(User, {
// //   foreignKey: "createdBy",
// //   onDelete: "RESTRICT",
// //   as: "creator",
// // });
// // User.hasMany(Party, {
// //   foreignKey: "voidedBy",
// //   onDelete: "SET NULL",
// //   as: "voidedParties",
// // });
// // Party.belongsTo(User, {
// //   foreignKey: "voidedBy",
// //   onDelete: "SET NULL",
// //   as: "voider",
// // });

// // // NEW (Phase C) - every physical card issued for this party, and
// // // every assignment-log row written for it (see card.ts's partyId and
// // // partyCardAssignment.ts's partyId).
// // Party.hasMany(Card, {
// //   foreignKey: "partyId",
// //   as: "cards",
// //   onDelete: "SET NULL",
// // });
// // Card.belongsTo(Party, { foreignKey: "partyId", onDelete: "SET NULL" });
// // Party.hasMany(PartyCardAssignment, {
// //   foreignKey: "partyId",
// //   as: "assignments",
// //   onDelete: "SET NULL",
// // });
// // PartyCardAssignment.belongsTo(Party, {
// //   foreignKey: "partyId",
// //   onDelete: "SET NULL",
// // });

// // export default Party;

// // src/db/models/party.ts
// //
// // A party (birthday, anniversary, corporate event, reunion, get-
// // together, or anything else - NOT limited to birthdays) as one
// // formal record: which booking/package it belongs to, how many cards
// // were issued, the list price, any manual discount (with a mandatory
// // reason), what was actually charged, and the game/soft-play settings
// // every card in it shares. See card.ts's partyId and
// // partyCardAssignment.ts's partyId for how individual physical cards
// // link back to this.
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Location from "./location";
// import Booking from "./booking";
// import Package from "./package";
// import CustomerPackage from "./customerPackage";
// import User from "./user";
// import Card from "./card";
// import PartyCardAssignment from "./partyCardAssignment";

// class Party extends Model<
//   InferAttributes<Party>,
//   InferCreationAttributes<Party>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare bookingId: string | null;
//   declare packageId: string | null;
//   declare customerPackageId: string | null;
//   declare label: string;
//   declare category: CreationOptional<
//     | "birthday_party"
//     | "anniversary"
//     | "corporate_event"
//     | "reunion"
//     | "get_together"
//     | "other"
//   >;
//   declare cardCount: number;
//   declare unitPrice: string;
//   declare listTotal: string;
//   declare discountAmount: CreationOptional<string>;
//   declare discountReason: string | null;
//   declare finalTotal: string;
//   declare softPlayMinutes: number | null;
//   declare gameEntitlements:
//     | { deviceId: string | null; maxPlays?: number }[]
//     | null;
//   declare status: CreationOptional<"active" | "voided">;
//   declare createdBy: string;
//   declare voidedAt: Date | null;
//   declare voidedBy: string | null;
//   // NEW - NULL while the party's bill is still open/editable; set once
//   // someone presses "Settle" (amount locked from then on).
//   declare settledAt: CreationOptional<Date | null>;
//   declare settledBy: CreationOptional<string | null>;
//   declare voidReason: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// Party.init(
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
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     bookingId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Booking, key: "id" },
//     },
//     packageId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Package, key: "id" },
//     },
//     customerPackageId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: CustomerPackage, key: "id" },
//     },
//     label: { type: DataTypes.STRING(100), allowNull: false },
//     category: {
//       type: DataTypes.ENUM(
//         "birthday_party",
//         "anniversary",
//         "corporate_event",
//         "reunion",
//         "get_together",
//         "other",
//       ),
//       allowNull: false,
//       defaultValue: "other",
//     },
//     cardCount: { type: DataTypes.INTEGER, allowNull: false },
//     unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     listTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     discountAmount: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     discountReason: { type: DataTypes.TEXT, allowNull: true },
//     finalTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     softPlayMinutes: { type: DataTypes.INTEGER, allowNull: true },
//     gameEntitlements: { type: DataTypes.JSON, allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "voided"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     voidedAt: { type: DataTypes.DATE, allowNull: true },
//     settledAt: { type: DataTypes.DATE, allowNull: true },
//     settledBy: { type: DataTypes.UUID, allowNull: true },
//     voidedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     voidReason: { type: DataTypes.STRING(300), allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "parties", sequelize, underscored: true, timestamps: false },
// );

// Tenant.hasMany(Party, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Party.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Party, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Party.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Booking.hasMany(Party, { foreignKey: "bookingId", onDelete: "SET NULL" });
// Party.belongsTo(Booking, { foreignKey: "bookingId", onDelete: "SET NULL" });
// Package.hasMany(Party, { foreignKey: "packageId", onDelete: "SET NULL" });
// Party.belongsTo(Package, { foreignKey: "packageId", onDelete: "SET NULL" });
// CustomerPackage.hasMany(Party, {
//   foreignKey: "customerPackageId",
//   onDelete: "SET NULL",
// });
// Party.belongsTo(CustomerPackage, {
//   foreignKey: "customerPackageId",
//   onDelete: "SET NULL",
// });
// User.hasMany(Party, {
//   foreignKey: "createdBy",
//   onDelete: "RESTRICT",
//   as: "createdParties",
// });
// Party.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "RESTRICT",
//   as: "creator",
// });
// User.hasMany(Party, {
//   foreignKey: "voidedBy",
//   onDelete: "SET NULL",
//   as: "voidedParties",
// });
// Party.belongsTo(User, {
//   foreignKey: "voidedBy",
//   onDelete: "SET NULL",
//   as: "voider",
// });

// // NEW (Phase C) - every physical card issued for this party, and
// // every assignment-log row written for it (see card.ts's partyId and
// // partyCardAssignment.ts's partyId).
// Party.hasMany(Card, {
//   foreignKey: "partyId",
//   as: "cards",
//   onDelete: "SET NULL",
// });
// Card.belongsTo(Party, { foreignKey: "partyId", onDelete: "SET NULL" });
// Party.hasMany(PartyCardAssignment, {
//   foreignKey: "partyId",
//   as: "assignments",
//   onDelete: "SET NULL",
// });
// PartyCardAssignment.belongsTo(Party, {
//   foreignKey: "partyId",
//   onDelete: "SET NULL",
// });

// export default Party;

// // src/db/models/party.ts
// //
// // A party (birthday, anniversary, corporate event, reunion, get-
// // together, or anything else - NOT limited to birthdays) as one
// // formal record: which booking/package it belongs to, how many cards
// // were issued, the list price, any manual discount (with a mandatory
// // reason), what was actually charged, and the game/soft-play settings
// // every card in it shares. See card.ts's partyId and
// // partyCardAssignment.ts's partyId for how individual physical cards
// // link back to this.
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Location from "./location";
// import Booking from "./booking";
// import Package from "./package";
// import CustomerPackage from "./customerPackage";
// import User from "./user";
// import Card from "./card";
// import PartyCardAssignment from "./partyCardAssignment";

// class Party extends Model<
//   InferAttributes<Party>,
//   InferCreationAttributes<Party>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare bookingId: string | null;
//   declare packageId: string | null;
//   declare customerPackageId: string | null;
//   declare label: string;
//   declare category: CreationOptional<
//     | "birthday_party"
//     | "anniversary"
//     | "corporate_event"
//     | "reunion"
//     | "get_together"
//     | "other"
//   >;
//   declare cardCount: number;
//   declare unitPrice: string;
//   declare listTotal: string;
//   declare discountAmount: CreationOptional<string>;
//   declare discountReason: string | null;
//   declare finalTotal: string;
//   declare softPlayMinutes: number | null;
//   declare gameEntitlements:
//     | { deviceId: string | null; maxPlays?: number }[]
//     | null;
//   declare status: CreationOptional<"active" | "voided">;
//   declare createdBy: string;
//   declare voidedAt: Date | null;
//   declare voidedBy: string | null;
//   declare voidReason: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// Party.init(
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
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     bookingId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Booking, key: "id" },
//     },
//     packageId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Package, key: "id" },
//     },
//     customerPackageId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: CustomerPackage, key: "id" },
//     },
//     label: { type: DataTypes.STRING(100), allowNull: false },
//     category: {
//       type: DataTypes.ENUM(
//         "birthday_party",
//         "anniversary",
//         "corporate_event",
//         "reunion",
//         "get_together",
//         "other",
//       ),
//       allowNull: false,
//       defaultValue: "other",
//     },
//     cardCount: { type: DataTypes.INTEGER, allowNull: false },
//     unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     listTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     discountAmount: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     discountReason: { type: DataTypes.TEXT, allowNull: true },
//     finalTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     softPlayMinutes: { type: DataTypes.INTEGER, allowNull: true },
//     gameEntitlements: { type: DataTypes.JSON, allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "voided"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     voidedAt: { type: DataTypes.DATE, allowNull: true },
//     voidedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     voidReason: { type: DataTypes.STRING(300), allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "parties", sequelize, underscored: true, timestamps: false },
// );

// Tenant.hasMany(Party, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Party.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Party, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Party.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Booking.hasMany(Party, { foreignKey: "bookingId", onDelete: "SET NULL" });
// Party.belongsTo(Booking, { foreignKey: "bookingId", onDelete: "SET NULL" });
// Package.hasMany(Party, { foreignKey: "packageId", onDelete: "SET NULL" });
// Party.belongsTo(Package, { foreignKey: "packageId", onDelete: "SET NULL" });
// CustomerPackage.hasMany(Party, {
//   foreignKey: "customerPackageId",
//   onDelete: "SET NULL",
// });
// Party.belongsTo(CustomerPackage, {
//   foreignKey: "customerPackageId",
//   onDelete: "SET NULL",
// });
// User.hasMany(Party, {
//   foreignKey: "createdBy",
//   onDelete: "RESTRICT",
//   as: "createdParties",
// });
// Party.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "RESTRICT",
//   as: "creator",
// });
// User.hasMany(Party, {
//   foreignKey: "voidedBy",
//   onDelete: "SET NULL",
//   as: "voidedParties",
// });
// Party.belongsTo(User, {
//   foreignKey: "voidedBy",
//   onDelete: "SET NULL",
//   as: "voider",
// });

// // NEW (Phase C) - every physical card issued for this party, and
// // every assignment-log row written for it (see card.ts's partyId and
// // partyCardAssignment.ts's partyId).
// Party.hasMany(Card, {
//   foreignKey: "partyId",
//   as: "cards",
//   onDelete: "SET NULL",
// });
// Card.belongsTo(Party, { foreignKey: "partyId", onDelete: "SET NULL" });
// Party.hasMany(PartyCardAssignment, {
//   foreignKey: "partyId",
//   as: "assignments",
//   onDelete: "SET NULL",
// });
// PartyCardAssignment.belongsTo(Party, {
//   foreignKey: "partyId",
//   onDelete: "SET NULL",
// });

// export default Party;

// src/db/models/party.ts
//
// A party (birthday, anniversary, corporate event, reunion, get-
// together, or anything else - NOT limited to birthdays) as one
// formal record: which booking/package it belongs to, how many cards
// were issued, the list price, any manual discount (with a mandatory
// reason), what was actually charged, and the game/soft-play settings
// every card in it shares. See card.ts's partyId and
// partyCardAssignment.ts's partyId for how individual physical cards
// link back to this.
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
import Booking from "./booking";
import Package from "./package";
import CustomerPackage from "./customerPackage";
import User from "./user";
import Card from "./card";
import PartyCardAssignment from "./partyCardAssignment";

class Party extends Model<
  InferAttributes<Party>,
  InferCreationAttributes<Party>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare bookingId: string | null;
  declare packageId: string | null;
  declare customerPackageId: string | null;
  declare label: string;
  declare category: CreationOptional<
    | "birthday_party"
    | "anniversary"
    | "corporate_event"
    | "reunion"
    | "get_together"
    | "other"
  >;
  declare cardCount: number;
  declare unitPrice: string;
  declare listTotal: string;
  declare discountAmount: CreationOptional<string>;
  declare discountReason: string | null;
  declare finalTotal: string;
  declare softPlayMinutes: number | null;
  declare gameEntitlements:
    | { deviceId: string | null; maxPlays?: number }[]
    | null;
  declare status: CreationOptional<"active" | "voided">;
  declare createdBy: string;
  declare voidedAt: Date | null;
  declare voidedBy: string | null;
  // NEW - NULL while the party's bill is still open/editable; set once
  // someone presses "Settle" (amount locked from then on).
  declare settledAt: CreationOptional<Date | null>;
  declare settledBy: CreationOptional<string | null>;
  // Phase 2 - the one number typed at the end: how many cards came back
  declare cardsReturned: CreationOptional<number | null>;
  declare voidReason: string | null;
  declare createdAt: CreationOptional<Date>;
}

Party.init(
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
    bookingId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Booking, key: "id" },
    },
    packageId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Package, key: "id" },
    },
    customerPackageId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: CustomerPackage, key: "id" },
    },
    label: { type: DataTypes.STRING(100), allowNull: false },
    category: {
      type: DataTypes.ENUM(
        "birthday_party",
        "anniversary",
        "corporate_event",
        "reunion",
        "get_together",
        "other",
      ),
      allowNull: false,
      defaultValue: "other",
    },
    cardCount: { type: DataTypes.INTEGER, allowNull: false },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    listTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    discountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    discountReason: { type: DataTypes.TEXT, allowNull: true },
    finalTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    softPlayMinutes: { type: DataTypes.INTEGER, allowNull: true },
    gameEntitlements: { type: DataTypes.JSON, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "voided"),
      allowNull: false,
      defaultValue: "active",
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    voidedAt: { type: DataTypes.DATE, allowNull: true },
    settledAt: { type: DataTypes.DATE, allowNull: true },
    settledBy: { type: DataTypes.UUID, allowNull: true },
    cardsReturned: { type: DataTypes.INTEGER, allowNull: true },
    voidedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    voidReason: { type: DataTypes.STRING(300), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "parties", sequelize, underscored: true, timestamps: false },
);

Tenant.hasMany(Party, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Party.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(Party, { foreignKey: "locationId", onDelete: "RESTRICT" });
Party.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });
Booking.hasMany(Party, { foreignKey: "bookingId", onDelete: "SET NULL" });
Party.belongsTo(Booking, { foreignKey: "bookingId", onDelete: "SET NULL" });
Package.hasMany(Party, { foreignKey: "packageId", onDelete: "SET NULL" });
Party.belongsTo(Package, { foreignKey: "packageId", onDelete: "SET NULL" });
CustomerPackage.hasMany(Party, {
  foreignKey: "customerPackageId",
  onDelete: "SET NULL",
});
Party.belongsTo(CustomerPackage, {
  foreignKey: "customerPackageId",
  onDelete: "SET NULL",
});
User.hasMany(Party, {
  foreignKey: "createdBy",
  onDelete: "RESTRICT",
  as: "createdParties",
});
Party.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "RESTRICT",
  as: "creator",
});
User.hasMany(Party, {
  foreignKey: "voidedBy",
  onDelete: "SET NULL",
  as: "voidedParties",
});
Party.belongsTo(User, {
  foreignKey: "voidedBy",
  onDelete: "SET NULL",
  as: "voider",
});

// NEW (Phase C) - every physical card issued for this party, and
// every assignment-log row written for it (see card.ts's partyId and
// partyCardAssignment.ts's partyId).
Party.hasMany(Card, {
  foreignKey: "partyId",
  as: "cards",
  onDelete: "SET NULL",
});
Card.belongsTo(Party, { foreignKey: "partyId", onDelete: "SET NULL" });
Party.hasMany(PartyCardAssignment, {
  foreignKey: "partyId",
  as: "assignments",
  onDelete: "SET NULL",
});
PartyCardAssignment.belongsTo(Party, {
  foreignKey: "partyId",
  onDelete: "SET NULL",
});

export default Party;

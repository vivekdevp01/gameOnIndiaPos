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
// // import User from "./user";

// // class Package extends Model<
// //   InferAttributes<Package>,
// //   InferCreationAttributes<Package>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   // NEW - Markdown-capable. Store managers can use **bold**, bullet
// //   // lists (- item), blank lines for paragraphs; the customer app
// //   // renders it formatted. Plain text is valid Markdown too, so this
// //   // is a strict superset of "just type a sentence" - nothing forces
// //   // any formatting to be used.
// //   declare description: string | null;
// //   // NEW - manual URL for now (paste a link); Cloudinary upload slots
// //   // into this same column later, no schema change needed.
// //   declare imageUrl: string | null;
// //   declare type:
// //     | "recharge_bonus"
// //     | "birthday_party"
// //     | "anniversary"
// //     | "corporate_event"
// //     | "reunion"
// //     | "get_together"
// //     | "punch_card"
// //     | "combo"
// //     | "vip"
// //     | "complimentary"
// //     | "other";
// //   // NEW - "flat" (default, today's behavior unchanged) means
// //   // basePrice is the total price. "per_head" means basePrice is a
// //   // rate multiplied by the guest count the customer enters - this is
// //   // how "700Rs/- Per Head" style pricing actually works.
// //   declare pricingType: CreationOptional<"flat" | "per_head">;
// //   declare basePrice: string;
// //   declare bonusValue: CreationOptional<string>;
// //   declare guestCount: number | null;
// //   // NEW - min/max guests for a per_head package (e.g. "minimum 10
// //   // guests"). Deliberately separate from guestCount above, which
// //   // other package types already use to mean "guests included in
// //   // this flat price" - that existing meaning is untouched.
// //   declare minGuests: number | null;
// //   declare maxGuests: number | null;
// //   declare validityDays: number | null;
// //   declare durationHours: string | null;
// //   declare validityHours: number | null;
// //   // NEW - short checklist lines ("Unlimited Games", "Burger, Noodles
// //   // & Fries"). Plain strings, not Markdown - keeps the rendered list
// //   // visually uniform (one consistent bullet/checkmark icon) rather
// //   // than allowing per-line formatting that could look inconsistent.
// //   declare inclusions: string[] | null;
// //   // NEW - same idea for terms & conditions (age limit, weight limit,
// //   // gift-machine limit, etc).
// //   declare terms: string[] | null;
// //   // NEW - optional badge like "Most Popular" on the customer card.
// //   declare highlightTag: string | null;
// //   // NEW - controls display order on the customer app (e.g.
// //   // Bronze/Silver/Gold) independent of price.
// //   declare displayOrder: CreationOptional<number>;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare createdBy: string | null;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Package.init(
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
// //     name: { type: DataTypes.STRING(150), allowNull: false },
// //     description: { type: DataTypes.TEXT, allowNull: true },
// //     imageUrl: { type: DataTypes.STRING(500), allowNull: true },
// //     type: {
// //       type: DataTypes.ENUM(
// //         "recharge_bonus",
// //         "birthday_party",
// //         "anniversary",
// //         "corporate_event",
// //         "reunion",
// //         "get_together",
// //         "punch_card",
// //         "combo",
// //         "vip",
// //         "complimentary",
// //         "other",
// //       ),
// //       allowNull: false,
// //     },
// //     pricingType: {
// //       type: DataTypes.ENUM("flat", "per_head"),
// //       allowNull: false,
// //       defaultValue: "flat",
// //     },
// //     basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     bonusValue: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     guestCount: { type: DataTypes.INTEGER, allowNull: true },
// //     minGuests: { type: DataTypes.INTEGER, allowNull: true },
// //     maxGuests: { type: DataTypes.INTEGER, allowNull: true },
// //     validityDays: { type: DataTypes.INTEGER, allowNull: true },
// //     durationHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
// //     validityHours: { type: DataTypes.INTEGER, allowNull: true },
// //     inclusions: { type: DataTypes.JSON, allowNull: true },
// //     terms: { type: DataTypes.JSON, allowNull: true },
// //     highlightTag: { type: DataTypes.STRING(50), allowNull: true },
// //     displayOrder: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     createdBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     deletedAt: { type: DataTypes.DATE, defaultValue: null },
// //   },
// //   { tableName: "packages", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Package, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Package.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Package, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Package.belongsTo(Location, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });
// // User.hasMany(Package, { foreignKey: "createdBy", onDelete: "SET NULL" });
// // Package.belongsTo(User, {
// //   foreignKey: "createdBy",
// //   onDelete: "SET NULL",
// //   as: "creator",
// // });

// // export default Package;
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
// import User from "./user";
// import CardCategory from "./cardCategory";

// class Package extends Model<
//   InferAttributes<Package>,
//   InferCreationAttributes<Package>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   // NEW - Markdown-capable. Store managers can use **bold**, bullet
//   // lists (- item), blank lines for paragraphs; the customer app
//   // renders it formatted. Plain text is valid Markdown too, so this
//   // is a strict superset of "just type a sentence" - nothing forces
//   // any formatting to be used.
//   declare description: string | null;
//   // NEW - manual URL for now (paste a link); Cloudinary upload slots
//   // into this same column later, no schema change needed.
//   declare imageUrl: string | null;
//   declare type:
//     | "recharge_bonus"
//     | "birthday_party"
//     | "anniversary"
//     | "corporate_event"
//     | "reunion"
//     | "get_together"
//     | "punch_card"
//     | "combo"
//     | "vip"
//     | "complimentary"
//     | "other";
//   // NEW - "flat" (default, today's behavior unchanged) means
//   // basePrice is the total price. "per_head" means basePrice is a
//   // rate multiplied by the guest count the customer enters - this is
//   // how "700Rs/- Per Head" style pricing actually works.
//   declare pricingType: CreationOptional<"flat" | "per_head">;
//   declare basePrice: string;
//   declare bonusValue: CreationOptional<string>;
//   declare guestCount: number | null;
//   // NEW - min/max guests for a per_head package (e.g. "minimum 10
//   // guests"). Deliberately separate from guestCount above, which
//   // other package types already use to mean "guests included in
//   // this flat price" - that existing meaning is untouched.
//   declare minGuests: number | null;
//   declare maxGuests: number | null;
//   declare validityDays: number | null;
//   declare durationHours: string | null;
//   declare validityHours: number | null;
//   // NEW - short checklist lines ("Unlimited Games", "Burger, Noodles
//   // & Fries"). Plain strings, not Markdown - keeps the rendered list
//   // visually uniform (one consistent bullet/checkmark icon) rather
//   // than allowing per-line formatting that could look inconsistent.
//   declare inclusions: string[] | null;
//   // NEW - same idea for terms & conditions (age limit, weight limit,
//   // gift-machine limit, etc).
//   declare terms: string[] | null;
//   // NEW - optional badge like "Most Popular" on the customer card.
//   declare highlightTag: string | null;
//   // NEW (Card Categories) - optional. When set, this package pins a
//   // FIXED category for every card created through it, skipping the
//   // amount-range check entirely (Package -> Range -> Manual priority
//   // order, see cardCategory.service.ts). Best for stores with
//   // discrete, fixed-price packages; left null means this package
//   // falls through to the amount-range/manual steps like any custom
//   // price would.
//   declare defaultCategoryId: string | null;
//   // NEW - controls display order on the customer app (e.g.
//   // Bronze/Silver/Gold) independent of price.
//   declare displayOrder: CreationOptional<number>;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare createdBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Package.init(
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
//     name: { type: DataTypes.STRING(150), allowNull: false },
//     description: { type: DataTypes.TEXT, allowNull: true },
//     imageUrl: { type: DataTypes.STRING(500), allowNull: true },
//     type: {
//       type: DataTypes.ENUM(
//         "recharge_bonus",
//         "birthday_party",
//         "anniversary",
//         "corporate_event",
//         "reunion",
//         "get_together",
//         "punch_card",
//         "combo",
//         "vip",
//         "complimentary",
//         "other",
//       ),
//       allowNull: false,
//     },
//     pricingType: {
//       type: DataTypes.ENUM("flat", "per_head"),
//       allowNull: false,
//       defaultValue: "flat",
//     },
//     basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     bonusValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     guestCount: { type: DataTypes.INTEGER, allowNull: true },
//     minGuests: { type: DataTypes.INTEGER, allowNull: true },
//     maxGuests: { type: DataTypes.INTEGER, allowNull: true },
//     validityDays: { type: DataTypes.INTEGER, allowNull: true },
//     durationHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
//     validityHours: { type: DataTypes.INTEGER, allowNull: true },
//     inclusions: { type: DataTypes.JSON, allowNull: true },
//     terms: { type: DataTypes.JSON, allowNull: true },
//     highlightTag: { type: DataTypes.STRING(50), allowNull: true },
//     defaultCategoryId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: CardCategory, key: "id" },
//     },
//     displayOrder: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "packages", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Package, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Package.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Package, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Package.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// User.hasMany(Package, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Package.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// CardCategory.hasMany(Package, {
//   foreignKey: "defaultCategoryId",
//   onDelete: "SET NULL",
// });
// Package.belongsTo(CardCategory, {
//   foreignKey: "defaultCategoryId",
//   onDelete: "SET NULL",
//   as: "defaultCategory",
// });

// export default Package;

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
// import User from "./user";

// class Package extends Model<
//   InferAttributes<Package>,
//   InferCreationAttributes<Package>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   // NEW - Markdown-capable. Store managers can use **bold**, bullet
//   // lists (- item), blank lines for paragraphs; the customer app
//   // renders it formatted. Plain text is valid Markdown too, so this
//   // is a strict superset of "just type a sentence" - nothing forces
//   // any formatting to be used.
//   declare description: string | null;
//   // NEW - manual URL for now (paste a link); Cloudinary upload slots
//   // into this same column later, no schema change needed.
//   declare imageUrl: string | null;
//   declare type:
//     | "recharge_bonus"
//     | "birthday_party"
//     | "anniversary"
//     | "corporate_event"
//     | "reunion"
//     | "get_together"
//     | "punch_card"
//     | "combo"
//     | "vip"
//     | "complimentary"
//     | "other";
//   // NEW - "flat" (default, today's behavior unchanged) means
//   // basePrice is the total price. "per_head" means basePrice is a
//   // rate multiplied by the guest count the customer enters - this is
//   // how "700Rs/- Per Head" style pricing actually works.
//   declare pricingType: CreationOptional<"flat" | "per_head">;
//   declare basePrice: string;
//   declare bonusValue: CreationOptional<string>;
//   declare guestCount: number | null;
//   // NEW - min/max guests for a per_head package (e.g. "minimum 10
//   // guests"). Deliberately separate from guestCount above, which
//   // other package types already use to mean "guests included in
//   // this flat price" - that existing meaning is untouched.
//   declare minGuests: number | null;
//   declare maxGuests: number | null;
//   declare validityDays: number | null;
//   declare durationHours: string | null;
//   declare validityHours: number | null;
//   // NEW - short checklist lines ("Unlimited Games", "Burger, Noodles
//   // & Fries"). Plain strings, not Markdown - keeps the rendered list
//   // visually uniform (one consistent bullet/checkmark icon) rather
//   // than allowing per-line formatting that could look inconsistent.
//   declare inclusions: string[] | null;
//   // NEW - same idea for terms & conditions (age limit, weight limit,
//   // gift-machine limit, etc).
//   declare terms: string[] | null;
//   // NEW - optional badge like "Most Popular" on the customer card.
//   declare highlightTag: string | null;
//   // NEW - controls display order on the customer app (e.g.
//   // Bronze/Silver/Gold) independent of price.
//   declare displayOrder: CreationOptional<number>;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare createdBy: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Package.init(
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
//     name: { type: DataTypes.STRING(150), allowNull: false },
//     description: { type: DataTypes.TEXT, allowNull: true },
//     imageUrl: { type: DataTypes.STRING(500), allowNull: true },
//     type: {
//       type: DataTypes.ENUM(
//         "recharge_bonus",
//         "birthday_party",
//         "anniversary",
//         "corporate_event",
//         "reunion",
//         "get_together",
//         "punch_card",
//         "combo",
//         "vip",
//         "complimentary",
//         "other",
//       ),
//       allowNull: false,
//     },
//     pricingType: {
//       type: DataTypes.ENUM("flat", "per_head"),
//       allowNull: false,
//       defaultValue: "flat",
//     },
//     basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     bonusValue: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     guestCount: { type: DataTypes.INTEGER, allowNull: true },
//     minGuests: { type: DataTypes.INTEGER, allowNull: true },
//     maxGuests: { type: DataTypes.INTEGER, allowNull: true },
//     validityDays: { type: DataTypes.INTEGER, allowNull: true },
//     durationHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
//     validityHours: { type: DataTypes.INTEGER, allowNull: true },
//     inclusions: { type: DataTypes.JSON, allowNull: true },
//     terms: { type: DataTypes.JSON, allowNull: true },
//     highlightTag: { type: DataTypes.STRING(50), allowNull: true },
//     displayOrder: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "packages", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Package, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Package.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Package, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Package.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// User.hasMany(Package, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Package.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Package;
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
import CardCategory from "./cardCategory";

class Package extends Model<
  InferAttributes<Package>,
  InferCreationAttributes<Package>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  // NEW - Markdown-capable. Store managers can use **bold**, bullet
  // lists (- item), blank lines for paragraphs; the customer app
  // renders it formatted. Plain text is valid Markdown too, so this
  // is a strict superset of "just type a sentence" - nothing forces
  // any formatting to be used.
  declare description: string | null;
  // NEW - manual URL for now (paste a link); Cloudinary upload slots
  // into this same column later, no schema change needed.
  declare imageUrl: string | null;
  declare type:
    | "recharge_bonus"
    | "birthday_party"
    | "anniversary"
    | "corporate_event"
    | "reunion"
    | "get_together"
    | "punch_card"
    | "combo"
    | "vip"
    | "complimentary"
    | "other";
  // NEW - "flat" (default, today's behavior unchanged) means
  // basePrice is the total price. "per_head" means basePrice is a
  // rate multiplied by the guest count the customer enters - this is
  // how "700Rs/- Per Head" style pricing actually works.
  declare pricingType: CreationOptional<"flat" | "per_head">;
  declare basePrice: string;
  declare bonusValue: CreationOptional<string>;
  declare guestCount: number | null;
  // NEW - min/max guests for a per_head package (e.g. "minimum 10
  // guests"). Deliberately separate from guestCount above, which
  // other package types already use to mean "guests included in
  // this flat price" - that existing meaning is untouched.
  declare minGuests: number | null;
  declare maxGuests: number | null;
  declare validityDays: number | null;
  declare durationHours: string | null;
  declare validityHours: number | null;
  // NEW - short checklist lines ("Unlimited Games", "Burger, Noodles
  // & Fries"). Plain strings, not Markdown - keeps the rendered list
  // visually uniform (one consistent bullet/checkmark icon) rather
  // than allowing per-line formatting that could look inconsistent.
  declare inclusions: string[] | null;
  // NEW - same idea for terms & conditions (age limit, weight limit,
  // gift-machine limit, etc).
  declare terms: string[] | null;
  // NEW - optional badge like "Most Popular" on the customer card.
  declare highlightTag: string | null;
  // NEW (Card Categories) - optional. When set, this package pins a
  // FIXED category for every card created through it, skipping the
  // amount-range check entirely (Package -> Range -> Manual priority
  // order, see cardCategory.service.ts). Best for stores with
  // discrete, fixed-price packages; left null means this package
  // falls through to the amount-range/manual steps like any custom
  // price would.
  declare defaultCategoryId: string | null;
  // NEW - controls display order on the customer app (e.g.
  // Bronze/Silver/Gold) independent of price.
  declare displayOrder: CreationOptional<number>;
  // NEW - preset games for a party made from this package.
  declare defaultDevices:
    | { deviceId: string; maxPlays?: number | null }[]
    | null;
  declare status: CreationOptional<"active" | "inactive">;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Package.init(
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
    name: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    imageUrl: { type: DataTypes.STRING(500), allowNull: true },
    type: {
      type: DataTypes.ENUM(
        "recharge_bonus",
        "birthday_party",
        "anniversary",
        "corporate_event",
        "reunion",
        "get_together",
        "punch_card",
        "combo",
        "vip",
        "complimentary",
        "other",
      ),
      allowNull: false,
    },
    pricingType: {
      type: DataTypes.ENUM("flat", "per_head"),
      allowNull: false,
      defaultValue: "flat",
    },
    basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    bonusValue: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    guestCount: { type: DataTypes.INTEGER, allowNull: true },
    minGuests: { type: DataTypes.INTEGER, allowNull: true },
    maxGuests: { type: DataTypes.INTEGER, allowNull: true },
    validityDays: { type: DataTypes.INTEGER, allowNull: true },
    durationHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    validityHours: { type: DataTypes.INTEGER, allowNull: true },
    inclusions: { type: DataTypes.JSON, allowNull: true },
    terms: { type: DataTypes.JSON, allowNull: true },
    highlightTag: { type: DataTypes.STRING(50), allowNull: true },
    defaultCategoryId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: CardCategory, key: "id" },
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    defaultDevices: { type: DataTypes.JSON, allowNull: true },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  { tableName: "packages", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Package, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Package.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(Package, { foreignKey: "locationId", onDelete: "RESTRICT" });
Package.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
User.hasMany(Package, { foreignKey: "createdBy", onDelete: "SET NULL" });
Package.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});

CardCategory.hasMany(Package, {
  foreignKey: "defaultCategoryId",
  onDelete: "SET NULL",
});
Package.belongsTo(CardCategory, {
  foreignKey: "defaultCategoryId",
  onDelete: "SET NULL",
  as: "defaultCategory",
});

export default Package;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";
// // import Customer from "./customer";
// // import Location from "./location";

// // class Card extends Model<InferAttributes<Card>, InferCreationAttributes<Card>> {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare customerId: string;
// //   declare issuedLocationId: string;
// //   declare rfidUid: string;
// //   declare mainBalance: CreationOptional<string>; // DECIMAL returns as string from mysql2 - never coerce to number for money math
// //   declare bonusBalance: CreationOptional<string>;
// //   declare points: CreationOptional<number>;
// //   declare status: CreationOptional<"active" | "blocked" | "expired" | "lost">;
// //   declare expireDate: string | null;
// //   declare lastPunchAt: Date | null;
// //   declare legacyGuid: string | null;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Card.init(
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
// //     customerId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Customer, key: "id" },
// //     },
// //     issuedLocationId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Location, key: "id" },
// //     },
// //     rfidUid: {
// //       type: DataTypes.STRING(64),
// //       allowNull: false,
// //     },
// //     mainBalance: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     bonusBalance: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     points: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "blocked", "expired", "lost"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     expireDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     lastPunchAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     legacyGuid: {
// //       type: DataTypes.STRING(100),
// //       allowNull: true,
// //     },
// //     createdAt: {
// //       type: DataTypes.DATE,
// //       defaultValue: DataTypes.NOW,
// //     },
// //     updatedAt: {
// //       type: DataTypes.DATE,
// //       defaultValue: DataTypes.NOW,
// //     },
// //     deletedAt: {
// //       type: DataTypes.DATE,
// //       defaultValue: null,
// //     },
// //   },
// //   {
// //     tableName: "cards",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Card, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Card.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // Customer.hasMany(Card, { foreignKey: "customerId", onDelete: "RESTRICT" });
// // Card.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });

// // Location.hasMany(Card, {
// //   foreignKey: "issuedLocationId",
// //   onDelete: "RESTRICT",
// // });
// // Card.belongsTo(Location, {
// //   foreignKey: "issuedLocationId",
// //   onDelete: "RESTRICT",
// // });

// // export default Card;

// // src/db/models/card.ts
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Customer from "./customer";
// import Location from "./location";

// class Card extends Model<InferAttributes<Card>, InferCreationAttributes<Card>> {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   // declare customerId: string;
//   declare customerId: string | null;
//   declare issuedLocationId: string;
//   declare rfidUid: string;
//   declare mainBalance: CreationOptional<string>;
//   declare bonusBalance: CreationOptional<string>;
//   declare ticketBalance: CreationOptional<number>; // renamed from `points`
//   declare timePlayBalance: CreationOptional<string>;
//   declare totalBalance: CreationOptional<string>; // VIRTUAL - mainBalance + bonusBalance, not stored
//   // declare status: CreationOptional<"active" | "blocked" | "expired" | "lost">;
//   declare status: CreationOptional<
//     "active" | "blocked" | "expired" | "lost" | "unassigned"
//   >; // "unassigned" added
//   declare expireDate: string | null;
//   declare lastPunchAt: Date | null;
//   declare legacyGuid: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Card.init(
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
//     customerId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Customer, key: "id" },
//     }, // allowNull now true
//     issuedLocationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     rfidUid: { type: DataTypes.STRING(64), allowNull: false },
//     mainBalance: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     bonusBalance: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     ticketBalance: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     timePlayBalance: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     totalBalance: {
//       type: DataTypes.VIRTUAL,
//       get() {
//         const main = parseFloat(
//           this.getDataValue("mainBalance") as unknown as string,
//         );
//         const bonus = parseFloat(
//           this.getDataValue("bonusBalance") as unknown as string,
//         );
//         return (main + bonus).toFixed(2);
//       },
//     },
//     status: {
//       type: DataTypes.ENUM(
//         "active",
//         "blocked",
//         "expired",
//         "lost",
//         "unassigned",
//       ),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     expireDate: { type: DataTypes.DATEONLY, allowNull: true },
//     lastPunchAt: { type: DataTypes.DATE, allowNull: true },
//     legacyGuid: { type: DataTypes.STRING(100), allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     deletedAt: { type: DataTypes.DATE, defaultValue: null },
//   },
//   { tableName: "cards", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Card, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Card.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Customer.hasMany(Card, { foreignKey: "customerId", onDelete: "RESTRICT" });
// Card.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });
// // No `as:` given, so the default alias is the model name: "Customer"
// // (capital C) - card.Customer.name, not card.customer.name.

// Location.hasMany(Card, {
//   foreignKey: "issuedLocationId",
//   onDelete: "RESTRICT",
// });
// Card.belongsTo(Location, {
//   foreignKey: "issuedLocationId",
//   onDelete: "RESTRICT",
// });

// export default Card;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Customer from "./customer";
// import Location from "./location";

// class Card extends Model<InferAttributes<Card>, InferCreationAttributes<Card>> {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare customerId: string;
//   declare issuedLocationId: string;
//   declare rfidUid: string;
//   declare mainBalance: CreationOptional<string>; // DECIMAL returns as string from mysql2 - never coerce to number for money math
//   declare bonusBalance: CreationOptional<string>;
//   declare points: CreationOptional<number>;
//   declare status: CreationOptional<"active" | "blocked" | "expired" | "lost">;
//   declare expireDate: string | null;
//   declare lastPunchAt: Date | null;
//   declare legacyGuid: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Card.init(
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
//     customerId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Customer, key: "id" },
//     },
//     issuedLocationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     rfidUid: {
//       type: DataTypes.STRING(64),
//       allowNull: false,
//     },
//     mainBalance: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     bonusBalance: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     points: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "blocked", "expired", "lost"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     expireDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     lastPunchAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     legacyGuid: {
//       type: DataTypes.STRING(100),
//       allowNull: true,
//     },
//     createdAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     updatedAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     deletedAt: {
//       type: DataTypes.DATE,
//       defaultValue: null,
//     },
//   },
//   {
//     tableName: "cards",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(Card, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Card.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Customer.hasMany(Card, { foreignKey: "customerId", onDelete: "RESTRICT" });
// Card.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });

// Location.hasMany(Card, {
//   foreignKey: "issuedLocationId",
//   onDelete: "RESTRICT",
// });
// Card.belongsTo(Location, {
//   foreignKey: "issuedLocationId",
//   onDelete: "RESTRICT",
// });

// export default Card;

// src/db/models/card.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Customer from "./customer";
import Location from "./location";

class Card extends Model<InferAttributes<Card>, InferCreationAttributes<Card>> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  // declare customerId: string;
  declare customerId: string | null;
  declare issuedLocationId: string;
  declare rfidUid: string;
  declare mainBalance: CreationOptional<string>;
  declare bonusBalance: CreationOptional<string>;
  declare ticketBalance: CreationOptional<number>; // renamed from `points`
  declare timePlayBalance: CreationOptional<string>;
  declare totalBalance: CreationOptional<string>; // VIRTUAL - mainBalance + bonusBalance, not stored
  // declare status: CreationOptional<"active" | "blocked" | "expired" | "lost">;
  declare status: CreationOptional<
    "active" | "blocked" | "expired" | "lost" | "unassigned"
  >; // "unassigned" added
  declare expireDate: string | null;
  declare lastPunchAt: Date | null;
  // "When was this card last linked to its CURRENT customer." Set
  // fresh on assignment, cleared to null while sitting unassigned -
  // getTransactionHistory filters on this so a reused card doesn't
  // leak a previous owner's history to whoever gets it next.
  declare assignedAt: Date | null;
  // Points to the card THIS one replaced, if any (set during
  // reissueCard). Lets transaction-history queries walk the chain
  // backwards and show continuous history across a reissue, instead
  // of the customer's history appearing to start over on a new card.
  declare previousCardId: string | null;
  declare legacyGuid: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Card.init(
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
    customerId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Customer, key: "id" },
    }, // allowNull now true
    issuedLocationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    rfidUid: { type: DataTypes.STRING(64), allowNull: false },
    mainBalance: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    bonusBalance: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    ticketBalance: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    timePlayBalance: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    totalBalance: {
      type: DataTypes.VIRTUAL,
      get() {
        const main = parseFloat(
          this.getDataValue("mainBalance") as unknown as string,
        );
        const bonus = parseFloat(
          this.getDataValue("bonusBalance") as unknown as string,
        );
        return (main + bonus).toFixed(2);
      },
    },
    status: {
      type: DataTypes.ENUM(
        "active",
        "blocked",
        "expired",
        "lost",
        "unassigned",
      ),
      allowNull: false,
      defaultValue: "active",
    },
    expireDate: { type: DataTypes.DATEONLY, allowNull: true },
    lastPunchAt: { type: DataTypes.DATE, allowNull: true },
    assignedAt: { type: DataTypes.DATE, allowNull: true },
    previousCardId: { type: DataTypes.UUID, allowNull: true },
    legacyGuid: { type: DataTypes.STRING(100), allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, defaultValue: null },
  },
  { tableName: "cards", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Card, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Card.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Customer.hasMany(Card, { foreignKey: "customerId", onDelete: "RESTRICT" });
Card.belongsTo(Customer, { foreignKey: "customerId", onDelete: "RESTRICT" });
// No `as:` given, so the default alias is the model name: "Customer"
// (capital C) - card.Customer.name, not card.customer.name.

Location.hasMany(Card, {
  foreignKey: "issuedLocationId",
  onDelete: "RESTRICT",
});
Card.belongsTo(Location, {
  foreignKey: "issuedLocationId",
  onDelete: "RESTRICT",
});

export default Card;

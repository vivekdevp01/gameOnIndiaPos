// // // // // import {
// // // // //   CreationOptional,
// // // // //   DataTypes,
// // // // //   InferAttributes,
// // // // //   InferCreationAttributes,
// // // // //   Model,
// // // // // } from "sequelize";
// // // // // import sequelize from "./sequelize";
// // // // // import Tenant from "./tenant";
// // // // // import Card from "./card";
// // // // // import Location from "./location";
// // // // // import User from "./user";
// // // // // import Package from "./package";

// // // // // class WalletTransaction extends Model<
// // // // //   InferAttributes<WalletTransaction>,
// // // // //   InferCreationAttributes<WalletTransaction>
// // // // // > {
// // // // //   declare id: CreationOptional<string>;
// // // // //   declare tenantId: string;
// // // // //   declare cardId: string;
// // // // //   declare locationId: string;
// // // // //   declare cashierId: string | null;
// // // // //   declare type: "recharge" | "deduct" | "adjustment" | "refund";
// // // // //   declare amountMain: CreationOptional<string>;
// // // // //   declare amountBonus: CreationOptional<string>;
// // // // //   declare discountPct: CreationOptional<string>;
// // // // //   declare finalAmount: string;
// // // // //   declare paymentMode: "CASH" | "CARD" | "UPI" | null;
// // // // //   declare packageId: string | null;
// // // // //   declare referenceId: string;
// // // // //   declare balanceAfterMain: string;
// // // // //   declare balanceAfterBonus: string;
// // // // //   declare createdAt: CreationOptional<Date>;
// // // // // }

// // // // // WalletTransaction.init(
// // // // //   {
// // // // //     id: {
// // // // //       type: DataTypes.UUID,
// // // // //       defaultValue: DataTypes.UUIDV4,
// // // // //       primaryKey: true,
// // // // //     },
// // // // //     tenantId: {
// // // // //       type: DataTypes.UUID,
// // // // //       allowNull: false,
// // // // //       references: { model: Tenant, key: "id" },
// // // // //     },
// // // // //     cardId: {
// // // // //       type: DataTypes.UUID,
// // // // //       allowNull: false,
// // // // //       references: { model: Card, key: "id" },
// // // // //     },
// // // // //     locationId: {
// // // // //       type: DataTypes.UUID,
// // // // //       allowNull: false,
// // // // //       references: { model: Location, key: "id" },
// // // // //     },
// // // // //     cashierId: {
// // // // //       type: DataTypes.UUID,
// // // // //       allowNull: true,
// // // // //       references: { model: User, key: "id" },
// // // // //     },
// // // // //     type: {
// // // // //       type: DataTypes.ENUM("recharge", "deduct", "adjustment", "refund"),
// // // // //       allowNull: false,
// // // // //     },
// // // // //     amountMain: {
// // // // //       type: DataTypes.DECIMAL(10, 2),
// // // // //       allowNull: false,
// // // // //       defaultValue: 0,
// // // // //     },
// // // // //     amountBonus: {
// // // // //       type: DataTypes.DECIMAL(10, 2),
// // // // //       allowNull: false,
// // // // //       defaultValue: 0,
// // // // //     },
// // // // //     discountPct: {
// // // // //       type: DataTypes.DECIMAL(5, 2),
// // // // //       allowNull: false,
// // // // //       defaultValue: 0,
// // // // //     },
// // // // //     finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // // // //     paymentMode: {
// // // // //       type: DataTypes.ENUM("CASH", "CARD", "UPI"),
// // // // //       allowNull: true,
// // // // //     },
// // // // //     packageId: {
// // // // //       type: DataTypes.UUID,
// // // // //       allowNull: true,
// // // // //       references: { model: Package, key: "id" },
// // // // //     },
// // // // //     referenceId: { type: DataTypes.STRING(100), allowNull: false },
// // // // //     balanceAfterMain: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // // // //     balanceAfterBonus: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // // //   },
// // // // //   {
// // // // //     tableName: "wallet_transactions",
// // // // //     sequelize,
// // // // //     underscored: true,
// // // // //     timestamps: true,
// // // // //     updatedAt: false,
// // // // //   },
// // // // // );

// // // // // Tenant.hasMany(WalletTransaction, {
// // // // //   foreignKey: "tenantId",
// // // // //   onDelete: "RESTRICT",
// // // // // });
// // // // // WalletTransaction.belongsTo(Tenant, {
// // // // //   foreignKey: "tenantId",
// // // // //   onDelete: "RESTRICT",
// // // // // });
// // // // // Card.hasMany(WalletTransaction, { foreignKey: "cardId", onDelete: "RESTRICT" });
// // // // // WalletTransaction.belongsTo(Card, {
// // // // //   foreignKey: "cardId",
// // // // //   onDelete: "RESTRICT",
// // // // // });
// // // // // Location.hasMany(WalletTransaction, {
// // // // //   foreignKey: "locationId",
// // // // //   onDelete: "RESTRICT",
// // // // // });
// // // // // WalletTransaction.belongsTo(Location, {
// // // // //   foreignKey: "locationId",
// // // // //   onDelete: "RESTRICT",
// // // // // });
// // // // // User.hasMany(WalletTransaction, {
// // // // //   foreignKey: "cashierId",
// // // // //   onDelete: "SET NULL",
// // // // // });
// // // // // WalletTransaction.belongsTo(User, {
// // // // //   foreignKey: "cashierId",
// // // // //   onDelete: "SET NULL",
// // // // // });
// // // // // Package.hasMany(WalletTransaction, {
// // // // //   foreignKey: "packageId",
// // // // //   onDelete: "SET NULL",
// // // // // });
// // // // // WalletTransaction.belongsTo(Package, {
// // // // //   foreignKey: "packageId",
// // // // //   onDelete: "SET NULL",
// // // // // });

// // // // // export default WalletTransaction;

// // // // // src/db/models/walletTransaction.ts
// // // // import {
// // // //   CreationOptional,
// // // //   DataTypes,
// // // //   InferAttributes,
// // // //   InferCreationAttributes,
// // // //   Model,
// // // // } from "sequelize";
// // // // import sequelize from "./sequelize";
// // // // import Tenant from "./tenant";
// // // // import Card from "./card";
// // // // import Location from "./location";
// // // // import User from "./user";
// // // // import Package from "./package";

// // // // class WalletTransaction extends Model<
// // // //   InferAttributes<WalletTransaction>,
// // // //   InferCreationAttributes<WalletTransaction>
// // // // > {
// // // //   declare id: CreationOptional<string>;
// // // //   declare tenantId: string;
// // // //   declare cardId: string;
// // // //   declare locationId: string;
// // // //   declare cashierId: string | null;
// // // //   declare type:
// // // //     | "recharge"
// // // //     | "deduct"
// // // //     | "adjustment"
// // // //     | "refund"
// // // //     | "ticket_credit"
// // // //     | "ticket_deposit";
// // // //   declare amountMain: CreationOptional<string>;
// // // //   declare amountBonus: CreationOptional<string>;
// // // //   declare amountTickets: CreationOptional<number>;
// // // //   declare discountPct: CreationOptional<string>;
// // // //   declare finalAmount: string;
// // // //   declare paymentMode: "CASH" | "CARD" | "UPI" | null;
// // // //   declare packageId: string | null;
// // // //   declare referenceId: string;
// // // //   declare balanceAfterMain: string;
// // // //   declare balanceAfterBonus: string;
// // // //   declare balanceAfterTickets: CreationOptional<number | null>;
// // // //   declare createdAt: CreationOptional<Date>;
// // // // }

// // // // WalletTransaction.init(
// // // //   {
// // // //     id: {
// // // //       type: DataTypes.UUID,
// // // //       defaultValue: DataTypes.UUIDV4,
// // // //       primaryKey: true,
// // // //     },
// // // //     tenantId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Tenant, key: "id" },
// // // //     },
// // // //     cardId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Card, key: "id" },
// // // //     },
// // // //     locationId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Location, key: "id" },
// // // //     },
// // // //     cashierId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: true,
// // // //       references: { model: User, key: "id" },
// // // //     },
// // // //     type: {
// // // //       type: DataTypes.ENUM(
// // // //         "recharge",
// // // //         "deduct",
// // // //         "adjustment",
// // // //         "refund",
// // // //         "ticket_credit",
// // // //         "ticket_deposit",
// // // //       ),
// // // //       allowNull: false,
// // // //     },
// // // //     amountMain: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     amountBonus: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     amountTickets: {
// // // //       type: DataTypes.INTEGER,
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     discountPct: {
// // // //       type: DataTypes.DECIMAL(5, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // // //     paymentMode: {
// // // //       type: DataTypes.ENUM("CASH", "CARD", "UPI"),
// // // //       allowNull: true,
// // // //     },
// // // //     packageId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: true,
// // // //       references: { model: Package, key: "id" },
// // // //     },
// // // //     referenceId: { type: DataTypes.STRING(100), allowNull: false },
// // // //     balanceAfterMain: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // // //     balanceAfterBonus: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // // //     balanceAfterTickets: { type: DataTypes.INTEGER, allowNull: true },
// // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //   },
// // // //   {
// // // //     tableName: "wallet_transactions",
// // // //     sequelize,
// // // //     underscored: true,
// // // //     timestamps: true,
// // // //     updatedAt: false,
// // // //   },
// // // // );

// // // // Tenant.hasMany(WalletTransaction, {
// // // //   foreignKey: "tenantId",
// // // //   onDelete: "RESTRICT",
// // // // });
// // // // WalletTransaction.belongsTo(Tenant, {
// // // //   foreignKey: "tenantId",
// // // //   onDelete: "RESTRICT",
// // // // });
// // // // Card.hasMany(WalletTransaction, { foreignKey: "cardId", onDelete: "RESTRICT" });
// // // // WalletTransaction.belongsTo(Card, {
// // // //   foreignKey: "cardId",
// // // //   onDelete: "RESTRICT",
// // // // });
// // // // Location.hasMany(WalletTransaction, {
// // // //   foreignKey: "locationId",
// // // //   onDelete: "RESTRICT",
// // // // });
// // // // WalletTransaction.belongsTo(Location, {
// // // //   foreignKey: "locationId",
// // // //   onDelete: "RESTRICT",
// // // // });
// // // // User.hasMany(WalletTransaction, {
// // // //   foreignKey: "cashierId",
// // // //   onDelete: "SET NULL",
// // // // });
// // // // WalletTransaction.belongsTo(User, {
// // // //   foreignKey: "cashierId",
// // // //   onDelete: "SET NULL",
// // // // });
// // // // Package.hasMany(WalletTransaction, {
// // // //   foreignKey: "packageId",
// // // //   onDelete: "SET NULL",
// // // // });
// // // // WalletTransaction.belongsTo(Package, {
// // // //   foreignKey: "packageId",
// // // //   onDelete: "SET NULL",
// // // // });

// // // // export default WalletTransaction;

// // // // src/db/models/walletTransaction.ts
// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Card from "./card";
// // // import Location from "./location";
// // // import User from "./user";
// // // import Package from "./package";

// // // class WalletTransaction extends Model<
// // //   InferAttributes<WalletTransaction>,
// // //   InferCreationAttributes<WalletTransaction>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare cardId: string;
// // //   declare locationId: string;
// // //   declare cashierId: string | null;
// // //   declare type:
// // //     | "recharge"
// // //     | "deduct"
// // //     | "adjustment"
// // //     | "refund"
// // //     | "ticket_credit"
// // //     | "ticket_deposit"
// // //     | "reversal"
// // //     | "reissue_fee";
// // //   declare amountMain: CreationOptional<string>;
// // //   declare amountBonus: CreationOptional<string>;
// // //   declare amountTickets: CreationOptional<number>;
// // //   declare discountPct: CreationOptional<string>;
// // //   declare finalAmount: string;
// // //   declare paymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
// // //   declare packageId: string | null;
// // //   declare referenceId: string;
// // //   declare balanceAfterMain: string;
// // //   declare balanceAfterBonus: string;
// // //   declare balanceAfterTickets: CreationOptional<number | null>;
// // //   declare isReversed: CreationOptional<boolean>;
// // //   declare reversedAt: Date | null;
// // //   declare reversedBy: string | null;
// // //   declare receiptNumber: string | null;
// // //   declare reversalReason:
// // //     | "wrong_package"
// // //     | "cashier_error"
// // //     | "customer_changed_mind"
// // //     | "duplicate_charge"
// // //     | "other"
// // //     | null;
// // //   declare reversalRemarks: string | null;
// // //   declare createdAt: CreationOptional<Date>;
// // // }

// // // WalletTransaction.init(
// // //   {
// // //     id: {
// // //       type: DataTypes.UUID,
// // //       defaultValue: DataTypes.UUIDV4,
// // //       primaryKey: true,
// // //     },
// // //     tenantId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Tenant, key: "id" },
// // //     },
// // //     cardId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Card, key: "id" },
// // //     },
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     cashierId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: true,
// // //       references: { model: User, key: "id" },
// // //     },
// // //     type: {
// // //       type: DataTypes.ENUM(
// // //         "recharge",
// // //         "deduct",
// // //         "adjustment",
// // //         "refund",
// // //         "ticket_credit",
// // //         "ticket_deposit",
// // //         "reversal",
// // //         "reissue_fee",
// // //       ),
// // //       allowNull: false,
// // //     },
// // //     amountMain: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     amountBonus: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     receiptNumber: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     amountTickets: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     discountPct: {
// // //       type: DataTypes.DECIMAL(5, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // //     paymentMode: {
// // //       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
// // //       allowNull: true,
// // //     },
// // //     packageId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: true,
// // //       references: { model: Package, key: "id" },
// // //     },
// // //     referenceId: { type: DataTypes.STRING(100), allowNull: false },
// // //     balanceAfterMain: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // //     balanceAfterBonus: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// // //     balanceAfterTickets: { type: DataTypes.INTEGER, allowNull: true },
// // //     isReversed: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     reversedAt: { type: DataTypes.DATE, allowNull: true },
// // //     reversedBy: {
// // //       type: DataTypes.UUID,
// // //       allowNull: true,
// // //       references: { model: User, key: "id" },
// // //     },
// // //     reversalReason: {
// // //       type: DataTypes.ENUM(
// // //         "wrong_package",
// // //         "cashier_error",
// // //         "customer_changed_mind",
// // //         "duplicate_charge",
// // //         "other",
// // //       ),
// // //       allowNull: true,
// // //     },
// // //     reversalRemarks: { type: DataTypes.TEXT, allowNull: true },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   {
// // //     tableName: "wallet_transactions",
// // //     sequelize,
// // //     underscored: true,
// // //     timestamps: true,
// // //     updatedAt: false,
// // //   },
// // // );

// // // Tenant.hasMany(WalletTransaction, {
// // //   foreignKey: "tenantId",
// // //   onDelete: "RESTRICT",
// // // });
// // // WalletTransaction.belongsTo(Tenant, {
// // //   foreignKey: "tenantId",
// // //   onDelete: "RESTRICT",
// // // });
// // // Card.hasMany(WalletTransaction, { foreignKey: "cardId", onDelete: "RESTRICT" });
// // // WalletTransaction.belongsTo(Card, {
// // //   foreignKey: "cardId",
// // //   onDelete: "RESTRICT",
// // // });
// // // Location.hasMany(WalletTransaction, {
// // //   foreignKey: "locationId",
// // //   onDelete: "RESTRICT",
// // // });
// // // WalletTransaction.belongsTo(Location, {
// // //   foreignKey: "locationId",
// // //   onDelete: "RESTRICT",
// // // });
// // // User.hasMany(WalletTransaction, {
// // //   foreignKey: "cashierId",
// // //   onDelete: "SET NULL",
// // // });
// // // WalletTransaction.belongsTo(User, {
// // //   foreignKey: "cashierId",
// // //   onDelete: "SET NULL",
// // // });
// // // Package.hasMany(WalletTransaction, {
// // //   foreignKey: "packageId",
// // //   onDelete: "SET NULL",
// // // });
// // // WalletTransaction.belongsTo(Package, {
// // //   foreignKey: "packageId",
// // //   onDelete: "SET NULL",
// // // });
// // // User.hasMany(WalletTransaction, {
// // //   foreignKey: "reversedBy",
// // //   onDelete: "SET NULL",
// // // });
// // // WalletTransaction.belongsTo(User, {
// // //   foreignKey: "reversedBy",
// // //   onDelete: "SET NULL",
// // //   as: "reverser",
// // // });

// // // export default WalletTransaction;

// // // src/db/models/walletTransaction.ts
// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";
// // import Card from "./card";
// // import Location from "./location";
// // import User from "./user";
// // import Package from "./package";

// // class WalletTransaction extends Model<
// //   InferAttributes<WalletTransaction>,
// //   InferCreationAttributes<WalletTransaction>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare cardId: string;
// //   declare locationId: string;
// //   declare cashierId: string | null;
// //   declare type:
// //     | "recharge"
// //     | "deduct"
// //     | "adjustment"
// //     | "refund"
// //     | "ticket_credit"
// //     | "ticket_deposit"
// //     | "ticket_redeem"
// //     | "reversal"
// //     | "reissue_fee";
// //   declare amountMain: CreationOptional<string>;
// //   declare amountBonus: CreationOptional<string>;
// //   declare amountTickets: CreationOptional<number>;
// //   declare discountPct: CreationOptional<string>;
// //   declare finalAmount: string;
// //   declare paymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
// //   declare packageId: string | null;
// //   declare referenceId: string;
// //   declare balanceAfterMain: string;
// //   declare balanceAfterBonus: string;
// //   declare balanceAfterTickets: CreationOptional<number | null>;
// //   declare isReversed: CreationOptional<boolean>;
// //   declare reversedAt: Date | null;
// //   declare reversedBy: string | null;
// //   declare receiptNumber: string | null;
// //   declare reversalReason:
// //     | "wrong_package"
// //     | "cashier_error"
// //     | "customer_changed_mind"
// //     | "duplicate_charge"
// //     | "other"
// //     | null;
// //   declare reversalRemarks: string | null;
// //   declare createdAt: CreationOptional<Date>;
// // }

// // WalletTransaction.init(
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
// //     cardId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Card, key: "id" },
// //     },
// //     locationId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: Location, key: "id" },
// //     },
// //     cashierId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     // ticket_credit = tap-to-add, staff crediting tickets won on the
// //     // machines. ticket_redeem = tickets spent at the prize counter.
// //     // ticket_deposit stays untouched by this feature - reserved separately.
// //     type: {
// //       type: DataTypes.ENUM(
// //         "recharge",
// //         "deduct",
// //         "adjustment",
// //         "refund",
// //         "ticket_credit",
// //         "ticket_deposit",
// //         "ticket_redeem",
// //         "reversal",
// //         "reissue_fee",
// //       ),
// //       allowNull: false,
// //     },
// //     amountMain: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     amountBonus: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     receiptNumber: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     amountTickets: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     discountPct: {
// //       type: DataTypes.DECIMAL(5, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     paymentMode: {
// //       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
// //       allowNull: true,
// //     },
// //     packageId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: Package, key: "id" },
// //     },
// //     referenceId: { type: DataTypes.STRING(100), allowNull: false },
// //     balanceAfterMain: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     balanceAfterBonus: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     balanceAfterTickets: { type: DataTypes.INTEGER, allowNull: true },
// //     isReversed: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     reversedAt: { type: DataTypes.DATE, allowNull: true },
// //     reversedBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     reversalReason: {
// //       type: DataTypes.ENUM(
// //         "wrong_package",
// //         "cashier_error",
// //         "customer_changed_mind",
// //         "duplicate_charge",
// //         "other",
// //       ),
// //       allowNull: true,
// //     },
// //     reversalRemarks: { type: DataTypes.TEXT, allowNull: true },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   {
// //     tableName: "wallet_transactions",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //     updatedAt: false,
// //   },
// // );

// // Tenant.hasMany(WalletTransaction, {
// //   foreignKey: "tenantId",
// //   onDelete: "RESTRICT",
// // });
// // WalletTransaction.belongsTo(Tenant, {
// //   foreignKey: "tenantId",
// //   onDelete: "RESTRICT",
// // });
// // Card.hasMany(WalletTransaction, { foreignKey: "cardId", onDelete: "RESTRICT" });
// // WalletTransaction.belongsTo(Card, {
// //   foreignKey: "cardId",
// //   onDelete: "RESTRICT",
// // });
// // Location.hasMany(WalletTransaction, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });
// // WalletTransaction.belongsTo(Location, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });

// // // Two separate User relationships (who processed it, who reversed it) -
// // // each needs its OWN alias on the hasMany side too, or Sequelize throws
// // // "alias WalletTransactions used in two separate associations" at
// // // model-load time, since a bare hasMany() defaults to the target model's
// // // plural name for every relation on that source model.
// // User.hasMany(WalletTransaction, {
// //   foreignKey: "cashierId",
// //   onDelete: "SET NULL",
// //   as: "cashierTransactions",
// // });
// // WalletTransaction.belongsTo(User, {
// //   foreignKey: "cashierId",
// //   onDelete: "SET NULL",
// //   as: "cashier",
// // });

// // User.hasMany(WalletTransaction, {
// //   foreignKey: "reversedBy",
// //   onDelete: "SET NULL",
// //   as: "reversedTransactions",
// // });
// // WalletTransaction.belongsTo(User, {
// //   foreignKey: "reversedBy",
// //   onDelete: "SET NULL",
// //   as: "reverser",
// // });

// // Package.hasMany(WalletTransaction, {
// //   foreignKey: "packageId",
// //   onDelete: "SET NULL",
// // });
// // WalletTransaction.belongsTo(Package, {
// //   foreignKey: "packageId",
// //   onDelete: "SET NULL",
// // });

// // export default WalletTransaction;

// // src/db/models/walletTransaction.ts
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
// import Package from "./package";

// class WalletTransaction extends Model<
//   InferAttributes<WalletTransaction>,
//   InferCreationAttributes<WalletTransaction>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare cardId: string;
//   declare locationId: string;
//   declare cashierId: string | null;
//   declare type:
//     | "recharge"
//     | "deduct"
//     | "adjustment"
//     | "refund"
//     | "ticket_credit"
//     | "ticket_deposit"
//     | "ticket_redeem"
//     | "reversal"
//     | "reissue_fee";
//   declare amountMain: CreationOptional<string>;
//   declare amountBonus: CreationOptional<string>;
//   declare amountTickets: CreationOptional<number>;
//   declare discountPct: CreationOptional<string>;
//   declare finalAmount: string;
//   declare paymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
//   declare packageId: string | null;
//   declare referenceId: string;
//   declare balanceAfterMain: string;
//   declare balanceAfterBonus: string;
//   declare balanceAfterTickets: CreationOptional<number | null>;
//   declare isReversed: CreationOptional<boolean>;
//   declare reversedAt: Date | null;
//   declare reversedBy: string | null;
//   declare receiptNumber: string | null;
//   declare reversalReason:
//     | "wrong_package"
//     | "cashier_error"
//     | "customer_changed_mind"
//     | "duplicate_charge"
//     | "other"
//     | null;
//   declare reversalRemarks: string | null;
//   // NEW - edit tracking for a mistaken payment mode, kept deliberately
//   // separate from reversal. A reversal voids the whole transaction; an
//   // edit corrects one field on a transaction that genuinely happened,
//   // just recorded with the wrong tender.
//   declare originalPaymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
//   declare paymentModeEditedBy: string | null;
//   declare paymentModeEditedAt: Date | null;
//   declare paymentModeEditReason: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// WalletTransaction.init(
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
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     cashierId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     // ticket_credit = tap-to-add, staff crediting tickets won on the
//     // machines. ticket_redeem = tickets spent at the prize counter.
//     // ticket_deposit stays untouched by this feature - reserved separately.
//     type: {
//       type: DataTypes.ENUM(
//         "recharge",
//         "deduct",
//         "adjustment",
//         "refund",
//         "ticket_credit",
//         "ticket_deposit",
//         "ticket_redeem",
//         "reversal",
//         "reissue_fee",
//       ),
//       allowNull: false,
//     },
//     amountMain: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     amountBonus: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     receiptNumber: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     amountTickets: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     discountPct: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     paymentMode: {
//       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
//       allowNull: true,
//     },
//     packageId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Package, key: "id" },
//     },
//     referenceId: { type: DataTypes.STRING(100), allowNull: false },
//     balanceAfterMain: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     balanceAfterBonus: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     balanceAfterTickets: { type: DataTypes.INTEGER, allowNull: true },
//     isReversed: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     reversedAt: { type: DataTypes.DATE, allowNull: true },
//     reversedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     reversalReason: {
//       type: DataTypes.ENUM(
//         "wrong_package",
//         "cashier_error",
//         "customer_changed_mind",
//         "duplicate_charge",
//         "other",
//       ),
//       allowNull: true,
//     },
//     reversalRemarks: { type: DataTypes.TEXT, allowNull: true },
//     originalPaymentMode: {
//       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
//       allowNull: true,
//     },
//     paymentModeEditedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
//     paymentModeEditReason: { type: DataTypes.TEXT, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "wallet_transactions",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//     updatedAt: false,
//   },
// );

// Tenant.hasMany(WalletTransaction, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// WalletTransaction.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// Card.hasMany(WalletTransaction, { foreignKey: "cardId", onDelete: "RESTRICT" });
// WalletTransaction.belongsTo(Card, {
//   foreignKey: "cardId",
//   onDelete: "RESTRICT",
// });
// Location.hasMany(WalletTransaction, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// WalletTransaction.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// // Two separate User relationships (who processed it, who reversed it) -
// // each needs its OWN alias on the hasMany side too, or Sequelize throws
// // "alias WalletTransactions used in two separate associations" at
// // model-load time, since a bare hasMany() defaults to the target model's
// // plural name for every relation on that source model.
// User.hasMany(WalletTransaction, {
//   foreignKey: "cashierId",
//   onDelete: "SET NULL",
//   as: "cashierTransactions",
// });
// WalletTransaction.belongsTo(User, {
//   foreignKey: "cashierId",
//   onDelete: "SET NULL",
//   as: "cashier",
// });

// User.hasMany(WalletTransaction, {
//   foreignKey: "reversedBy",
//   onDelete: "SET NULL",
//   as: "reversedTransactions",
// });
// WalletTransaction.belongsTo(User, {
//   foreignKey: "reversedBy",
//   onDelete: "SET NULL",
//   as: "reverser",
// });

// Package.hasMany(WalletTransaction, {
//   foreignKey: "packageId",
//   onDelete: "SET NULL",
// });
// WalletTransaction.belongsTo(Package, {
//   foreignKey: "packageId",
//   onDelete: "SET NULL",
// });

// User.hasMany(WalletTransaction, {
//   foreignKey: "paymentModeEditedBy",
//   onDelete: "RESTRICT",
//   as: "paymentModeEditedTransactions",
// });
// WalletTransaction.belongsTo(User, {
//   foreignKey: "paymentModeEditedBy",
//   onDelete: "RESTRICT",
//   as: "paymentModeEditor",
// });

// export default WalletTransaction;
// src/db/models/walletTransaction.ts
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
import Package from "./package";

class WalletTransaction extends Model<
  InferAttributes<WalletTransaction>,
  InferCreationAttributes<WalletTransaction>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare cardId: string;
  declare locationId: string;
  declare cashierId: string | null;
  declare type:
    | "recharge"
    | "deduct"
    | "adjustment"
    | "refund"
    | "ticket_credit"
    | "ticket_deposit"
    | "ticket_redeem"
    | "reversal"
    | "reissue_fee"
    // NEW - a legacy customer's old balance being manually carried
    // onto a new card. Deliberately its own type, never "recharge" -
    // this is what lets getRevenue() and every report exclude it from
    // real money collected without any extra filtering logic; it's
    // simply a different type they were never summing in the first
    // place.
    | "migration_credit";
  declare amountMain: CreationOptional<string>;
  declare amountBonus: CreationOptional<string>;
  declare amountTickets: CreationOptional<number>;
  declare discountPct: CreationOptional<string>;
  declare finalAmount: string;
  declare paymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
  declare packageId: string | null;
  declare referenceId: string;
  declare balanceAfterMain: string;
  declare balanceAfterBonus: string;
  declare balanceAfterTickets: CreationOptional<number | null>;
  declare isReversed: CreationOptional<boolean>;
  declare reversedAt: Date | null;
  declare reversedBy: string | null;
  declare receiptNumber: string | null;
  declare reversalReason:
    | "wrong_package"
    | "cashier_error"
    | "customer_changed_mind"
    | "duplicate_charge"
    | "other"
    | null;
  declare reversalRemarks: string | null;
  // NEW - edit tracking for a mistaken payment mode, kept deliberately
  // separate from reversal. A reversal voids the whole transaction; an
  // edit corrects one field on a transaction that genuinely happened,
  // just recorded with the wrong tender.
  declare originalPaymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
  declare paymentModeEditedBy: string | null;
  declare paymentModeEditedAt: Date | null;
  declare paymentModeEditReason: string | null;
  declare createdAt: CreationOptional<Date>;
}

WalletTransaction.init(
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
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    cashierId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    // ticket_credit = tap-to-add, staff crediting tickets won on the
    // machines. ticket_redeem = tickets spent at the prize counter.
    // ticket_deposit stays untouched by this feature - reserved separately.
    // migration_credit = a legacy customer's old balance manually
    // carried onto a new card - never counted as revenue anywhere.
    type: {
      type: DataTypes.ENUM(
        "recharge",
        "deduct",
        "adjustment",
        "refund",
        "ticket_credit",
        "ticket_deposit",
        "ticket_redeem",
        "reversal",
        "reissue_fee",
        "migration_credit",
      ),
      allowNull: false,
    },
    amountMain: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    amountBonus: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    receiptNumber: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    amountTickets: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    discountPct: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 0,
    },
    finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    paymentMode: {
      type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
      allowNull: true,
    },
    packageId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Package, key: "id" },
    },
    referenceId: { type: DataTypes.STRING(100), allowNull: false },
    balanceAfterMain: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    balanceAfterBonus: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    balanceAfterTickets: { type: DataTypes.INTEGER, allowNull: true },
    isReversed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    reversedAt: { type: DataTypes.DATE, allowNull: true },
    reversedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    reversalReason: {
      type: DataTypes.ENUM(
        "wrong_package",
        "cashier_error",
        "customer_changed_mind",
        "duplicate_charge",
        "other",
      ),
      allowNull: true,
    },
    reversalRemarks: { type: DataTypes.TEXT, allowNull: true },
    originalPaymentMode: {
      type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
      allowNull: true,
    },
    paymentModeEditedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
    paymentModeEditReason: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "wallet_transactions",
    sequelize,
    underscored: true,
    timestamps: true,
    updatedAt: false,
  },
);

Tenant.hasMany(WalletTransaction, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
WalletTransaction.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
Card.hasMany(WalletTransaction, { foreignKey: "cardId", onDelete: "RESTRICT" });
WalletTransaction.belongsTo(Card, {
  foreignKey: "cardId",
  onDelete: "RESTRICT",
});
Location.hasMany(WalletTransaction, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
WalletTransaction.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

// Two separate User relationships (who processed it, who reversed it) -
// each needs its OWN alias on the hasMany side too, or Sequelize throws
// "alias WalletTransactions used in two separate associations" at
// model-load time, since a bare hasMany() defaults to the target model's
// plural name for every relation on that source model.
User.hasMany(WalletTransaction, {
  foreignKey: "cashierId",
  onDelete: "SET NULL",
  as: "cashierTransactions",
});
WalletTransaction.belongsTo(User, {
  foreignKey: "cashierId",
  onDelete: "SET NULL",
  as: "cashier",
});

User.hasMany(WalletTransaction, {
  foreignKey: "reversedBy",
  onDelete: "SET NULL",
  as: "reversedTransactions",
});
WalletTransaction.belongsTo(User, {
  foreignKey: "reversedBy",
  onDelete: "SET NULL",
  as: "reverser",
});

Package.hasMany(WalletTransaction, {
  foreignKey: "packageId",
  onDelete: "SET NULL",
});
WalletTransaction.belongsTo(Package, {
  foreignKey: "packageId",
  onDelete: "SET NULL",
});

User.hasMany(WalletTransaction, {
  foreignKey: "paymentModeEditedBy",
  onDelete: "RESTRICT",
  as: "paymentModeEditedTransactions",
});
WalletTransaction.belongsTo(User, {
  foreignKey: "paymentModeEditedBy",
  onDelete: "RESTRICT",
  as: "paymentModeEditor",
});

export default WalletTransaction;

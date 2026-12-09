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
// // // import Device from "./device";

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
// // //     | "ticket_redeem"
// // //     | "reversal"
// // //     | "reissue_fee"
// // //     | "migration_credit";
// // //   declare cardType: CreationOptional<
// // //     "customer" | "master" | "technician" | "soft_play_exit" | "party"
// // //   >;
// // //   declare deviceId: string | null;
// // //   declare amountMain: CreationOptional<string>;
// // //   declare amountBonus: CreationOptional<string>;
// // //   declare amountTickets: CreationOptional<number>;
// // //   // NEW - what the reader reported for THIS specific WIN_TICKETS
// // //   // event (0: E-ticket, 1: Physical). Only ever meaningful on
// // //   // ticket_credit rows; every other type just carries the column's
// // //   // default. Deliberately per-transaction, not read from the
// // //   // device's own default ticketType setting - the reader sends this
// // //   // explicitly every time, so we record exactly what it said rather
// // //   // than assuming from the device's static config.
// // //   declare ticketType: CreationOptional<0 | 1>;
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
// // //   declare originalPaymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
// // //   declare paymentModeEditedBy: string | null;
// // //   declare paymentModeEditedAt: Date | null;
// // //   declare paymentModeEditReason: string | null;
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
// // //         "ticket_redeem",
// // //         "reversal",
// // //         "reissue_fee",
// // //         "migration_credit",
// // //       ),
// // //       allowNull: false,
// // //     },
// // //     cardType: {
// // //       type: DataTypes.ENUM(
// // //         "customer",
// // //         "master",
// // //         "technician",
// // //         "soft_play_exit",
// // //         "party",
// // //       ),
// // //       allowNull: false,
// // //       defaultValue: "customer",
// // //     },
// // //     deviceId: { type: DataTypes.UUID, allowNull: true },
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
// // //     ticketType: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 1, // Physical - matches this tenant's real hardware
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
// // //     originalPaymentMode: {
// // //       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
// // //       allowNull: true,
// // //     },
// // //     paymentModeEditedBy: {
// // //       type: DataTypes.UUID,
// // //       allowNull: true,
// // //       references: { model: User, key: "id" },
// // //     },
// // //     paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
// // //     paymentModeEditReason: { type: DataTypes.TEXT, allowNull: true },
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
// // //   as: "cashierTransactions",
// // // });
// // // WalletTransaction.belongsTo(User, {
// // //   foreignKey: "cashierId",
// // //   onDelete: "SET NULL",
// // //   as: "cashier",
// // // });

// // // User.hasMany(WalletTransaction, {
// // //   foreignKey: "reversedBy",
// // //   onDelete: "SET NULL",
// // //   as: "reversedTransactions",
// // // });
// // // WalletTransaction.belongsTo(User, {
// // //   foreignKey: "reversedBy",
// // //   onDelete: "SET NULL",
// // //   as: "reverser",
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
// // //   foreignKey: "paymentModeEditedBy",
// // //   onDelete: "RESTRICT",
// // //   as: "paymentModeEditedTransactions",
// // // });
// // // WalletTransaction.belongsTo(User, {
// // //   foreignKey: "paymentModeEditedBy",
// // //   onDelete: "RESTRICT",
// // //   as: "paymentModeEditor",
// // // });

// // // Device.hasMany(WalletTransaction, {
// // //   foreignKey: "deviceId",
// // //   onDelete: "SET NULL",
// // // });
// // // WalletTransaction.belongsTo(Device, {
// // //   foreignKey: "deviceId",
// // //   onDelete: "SET NULL",
// // // });
// // // export default WalletTransaction;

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
// // import Device from "./device";
// // import Coupon from "./coupon";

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
// //     | "reissue_fee"
// //     | "migration_credit";
// //   declare cardType: CreationOptional<
// //     "customer" | "master" | "technician" | "soft_play_exit" | "party"
// //   >;
// //   declare deviceId: string | null;
// //   declare amountMain: CreationOptional<string>;
// //   declare amountBonus: CreationOptional<string>;
// //   declare amountTickets: CreationOptional<number>;
// //   declare ticketType: CreationOptional<0 | 1>;
// //   declare discountPct: CreationOptional<string>;
// //   // NEW (Phase A) - which coupon, if any, discounted this sale, and
// //   // the exact rupee amount it took off. Set together, always both
// //   // null or both filled - see card.service.ts's recharge()/
// //   // registerCustomerWithCard(). Never touched by anything else, so a
// //   // reversal row (type: "reversal") simply has neither.
// //   declare couponId: string | null;
// //   declare discountAmount: string | null;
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
// //   declare originalPaymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
// //   declare paymentModeEditedBy: string | null;
// //   declare paymentModeEditedAt: Date | null;
// //   declare paymentModeEditReason: string | null;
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
// //         "migration_credit",
// //       ),
// //       allowNull: false,
// //     },
// //     cardType: {
// //       type: DataTypes.ENUM(
// //         "customer",
// //         "master",
// //         "technician",
// //         "soft_play_exit",
// //         "party",
// //       ),
// //       allowNull: false,
// //       defaultValue: "customer",
// //     },
// //     deviceId: { type: DataTypes.UUID, allowNull: true },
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
// //     ticketType: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     discountPct: {
// //       type: DataTypes.DECIMAL(5, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     // NEW (Phase A)
// //     couponId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: Coupon, key: "id" },
// //     },
// //     discountAmount: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: true,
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
// //     originalPaymentMode: {
// //       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
// //       allowNull: true,
// //     },
// //     paymentModeEditedBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
// //     paymentModeEditReason: { type: DataTypes.TEXT, allowNull: true },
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

// // User.hasMany(WalletTransaction, {
// //   foreignKey: "paymentModeEditedBy",
// //   onDelete: "RESTRICT",
// //   as: "paymentModeEditedTransactions",
// // });
// // WalletTransaction.belongsTo(User, {
// //   foreignKey: "paymentModeEditedBy",
// //   onDelete: "RESTRICT",
// //   as: "paymentModeEditor",
// // });

// // Device.hasMany(WalletTransaction, {
// //   foreignKey: "deviceId",
// //   onDelete: "SET NULL",
// // });
// // WalletTransaction.belongsTo(Device, {
// //   foreignKey: "deviceId",
// //   onDelete: "SET NULL",
// // });

// // // NEW (Phase A)
// // Coupon.hasMany(WalletTransaction, {
// //   foreignKey: "couponId",
// //   onDelete: "SET NULL",
// // });
// // WalletTransaction.belongsTo(Coupon, {
// //   foreignKey: "couponId",
// //   onDelete: "SET NULL",
// // });

// // export default WalletTransaction;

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
// // import Device from "./device";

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
// //     | "reissue_fee"
// //     | "migration_credit";
// //   declare cardType: CreationOptional<
// //     "customer" | "master" | "technician" | "soft_play_exit" | "party"
// //   >;
// //   declare deviceId: string | null;
// //   declare amountMain: CreationOptional<string>;
// //   declare amountBonus: CreationOptional<string>;
// //   declare amountTickets: CreationOptional<number>;
// //   // NEW - what the reader reported for THIS specific WIN_TICKETS
// //   // event (0: E-ticket, 1: Physical). Only ever meaningful on
// //   // ticket_credit rows; every other type just carries the column's
// //   // default. Deliberately per-transaction, not read from the
// //   // device's own default ticketType setting - the reader sends this
// //   // explicitly every time, so we record exactly what it said rather
// //   // than assuming from the device's static config.
// //   declare ticketType: CreationOptional<0 | 1>;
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
// //   declare originalPaymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
// //   declare paymentModeEditedBy: string | null;
// //   declare paymentModeEditedAt: Date | null;
// //   declare paymentModeEditReason: string | null;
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
// //         "migration_credit",
// //       ),
// //       allowNull: false,
// //     },
// //     cardType: {
// //       type: DataTypes.ENUM(
// //         "customer",
// //         "master",
// //         "technician",
// //         "soft_play_exit",
// //         "party",
// //       ),
// //       allowNull: false,
// //       defaultValue: "customer",
// //     },
// //     deviceId: { type: DataTypes.UUID, allowNull: true },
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
// //     ticketType: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 1, // Physical - matches this tenant's real hardware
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
// //     originalPaymentMode: {
// //       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
// //       allowNull: true,
// //     },
// //     paymentModeEditedBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
// //     paymentModeEditReason: { type: DataTypes.TEXT, allowNull: true },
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

// // User.hasMany(WalletTransaction, {
// //   foreignKey: "paymentModeEditedBy",
// //   onDelete: "RESTRICT",
// //   as: "paymentModeEditedTransactions",
// // });
// // WalletTransaction.belongsTo(User, {
// //   foreignKey: "paymentModeEditedBy",
// //   onDelete: "RESTRICT",
// //   as: "paymentModeEditor",
// // });

// // Device.hasMany(WalletTransaction, {
// //   foreignKey: "deviceId",
// //   onDelete: "SET NULL",
// // });
// // WalletTransaction.belongsTo(Device, {
// //   foreignKey: "deviceId",
// //   onDelete: "SET NULL",
// // });
// // export default WalletTransaction;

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
// import Device from "./device";
// import Coupon from "./coupon";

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
//     | "reissue_fee"
//     | "migration_credit"
//     | "merge_credit";
//   declare cardType: CreationOptional<
//     "customer" | "master" | "technician" | "soft_play_exit" | "party"
//   >;
//   declare deviceId: string | null;
//   declare amountMain: CreationOptional<string>;
//   declare amountBonus: CreationOptional<string>;
//   declare amountTickets: CreationOptional<number>;
//   declare ticketType: CreationOptional<0 | 1>;
//   declare discountPct: CreationOptional<string>;
//   // NEW (Phase A) - which coupon, if any, discounted this sale, and
//   // the exact rupee amount it took off. Set together, always both
//   // null or both filled - see card.service.ts's recharge()/
//   // registerCustomerWithCard(). Never touched by anything else, so a
//   // reversal row (type: "reversal") simply has neither.
//   declare couponId: string | null;
//   declare discountAmount: string | null;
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
//         "migration_credit",
//         // NEW - card-merge feature: moving 4 of a customer's cards'
//         // balances onto one surviving card. Its own type, same reason
//         // migration_credit got one - this must never be double-counted
//         // as a fresh "recharge" in getRevenue() or any report that
//         // sums recharges, since no money changed hands today.
//         "merge_credit",
//       ),
//       allowNull: false,
//     },
//     cardType: {
//       type: DataTypes.ENUM(
//         "customer",
//         "master",
//         "technician",
//         "soft_play_exit",
//         "party",
//       ),
//       allowNull: false,
//       defaultValue: "customer",
//     },
//     deviceId: { type: DataTypes.UUID, allowNull: true },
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
//     ticketType: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     discountPct: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     // NEW (Phase A)
//     couponId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Coupon, key: "id" },
//     },
//     discountAmount: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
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

// Device.hasMany(WalletTransaction, {
//   foreignKey: "deviceId",
//   onDelete: "SET NULL",
// });
// WalletTransaction.belongsTo(Device, {
//   foreignKey: "deviceId",
//   onDelete: "SET NULL",
// });

// // NEW (Phase A)
// Coupon.hasMany(WalletTransaction, {
//   foreignKey: "couponId",
//   onDelete: "SET NULL",
// });
// WalletTransaction.belongsTo(Coupon, {
//   foreignKey: "couponId",
//   onDelete: "SET NULL",
// });

// export default WalletTransaction;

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
// // import Device from "./device";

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
// //     | "reissue_fee"
// //     | "migration_credit";
// //   declare cardType: CreationOptional<
// //     "customer" | "master" | "technician" | "soft_play_exit" | "party"
// //   >;
// //   declare deviceId: string | null;
// //   declare amountMain: CreationOptional<string>;
// //   declare amountBonus: CreationOptional<string>;
// //   declare amountTickets: CreationOptional<number>;
// //   // NEW - what the reader reported for THIS specific WIN_TICKETS
// //   // event (0: E-ticket, 1: Physical). Only ever meaningful on
// //   // ticket_credit rows; every other type just carries the column's
// //   // default. Deliberately per-transaction, not read from the
// //   // device's own default ticketType setting - the reader sends this
// //   // explicitly every time, so we record exactly what it said rather
// //   // than assuming from the device's static config.
// //   declare ticketType: CreationOptional<0 | 1>;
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
// //   declare originalPaymentMode: "CASH" | "CARD" | "UPI" | "MIXED" | null;
// //   declare paymentModeEditedBy: string | null;
// //   declare paymentModeEditedAt: Date | null;
// //   declare paymentModeEditReason: string | null;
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
// //         "migration_credit",
// //       ),
// //       allowNull: false,
// //     },
// //     cardType: {
// //       type: DataTypes.ENUM(
// //         "customer",
// //         "master",
// //         "technician",
// //         "soft_play_exit",
// //         "party",
// //       ),
// //       allowNull: false,
// //       defaultValue: "customer",
// //     },
// //     deviceId: { type: DataTypes.UUID, allowNull: true },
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
// //     ticketType: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 1, // Physical - matches this tenant's real hardware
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
// //     originalPaymentMode: {
// //       type: DataTypes.ENUM("CASH", "CARD", "UPI", "MIXED"),
// //       allowNull: true,
// //     },
// //     paymentModeEditedBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     paymentModeEditedAt: { type: DataTypes.DATE, allowNull: true },
// //     paymentModeEditReason: { type: DataTypes.TEXT, allowNull: true },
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

// // User.hasMany(WalletTransaction, {
// //   foreignKey: "paymentModeEditedBy",
// //   onDelete: "RESTRICT",
// //   as: "paymentModeEditedTransactions",
// // });
// // WalletTransaction.belongsTo(User, {
// //   foreignKey: "paymentModeEditedBy",
// //   onDelete: "RESTRICT",
// //   as: "paymentModeEditor",
// // });

// // Device.hasMany(WalletTransaction, {
// //   foreignKey: "deviceId",
// //   onDelete: "SET NULL",
// // });
// // WalletTransaction.belongsTo(Device, {
// //   foreignKey: "deviceId",
// //   onDelete: "SET NULL",
// // });
// // export default WalletTransaction;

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
// import Device from "./device";
// import Coupon from "./coupon";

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
//     | "reissue_fee"
//     | "migration_credit";
//   declare cardType: CreationOptional<
//     "customer" | "master" | "technician" | "soft_play_exit" | "party"
//   >;
//   declare deviceId: string | null;
//   declare amountMain: CreationOptional<string>;
//   declare amountBonus: CreationOptional<string>;
//   declare amountTickets: CreationOptional<number>;
//   declare ticketType: CreationOptional<0 | 1>;
//   declare discountPct: CreationOptional<string>;
//   // NEW (Phase A) - which coupon, if any, discounted this sale, and
//   // the exact rupee amount it took off. Set together, always both
//   // null or both filled - see card.service.ts's recharge()/
//   // registerCustomerWithCard(). Never touched by anything else, so a
//   // reversal row (type: "reversal") simply has neither.
//   declare couponId: string | null;
//   declare discountAmount: string | null;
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
//         "migration_credit",
//       ),
//       allowNull: false,
//     },
//     cardType: {
//       type: DataTypes.ENUM(
//         "customer",
//         "master",
//         "technician",
//         "soft_play_exit",
//         "party",
//       ),
//       allowNull: false,
//       defaultValue: "customer",
//     },
//     deviceId: { type: DataTypes.UUID, allowNull: true },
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
//     ticketType: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     discountPct: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     // NEW (Phase A)
//     couponId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Coupon, key: "id" },
//     },
//     discountAmount: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: true,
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

// Device.hasMany(WalletTransaction, {
//   foreignKey: "deviceId",
//   onDelete: "SET NULL",
// });
// WalletTransaction.belongsTo(Device, {
//   foreignKey: "deviceId",
//   onDelete: "SET NULL",
// });

// // NEW (Phase A)
// Coupon.hasMany(WalletTransaction, {
//   foreignKey: "couponId",
//   onDelete: "SET NULL",
// });
// WalletTransaction.belongsTo(Coupon, {
//   foreignKey: "couponId",
//   onDelete: "SET NULL",
// });

// export default WalletTransaction;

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
// import Device from "./device";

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
//     | "reissue_fee"
//     | "migration_credit";
//   declare cardType: CreationOptional<
//     "customer" | "master" | "technician" | "soft_play_exit" | "party"
//   >;
//   declare deviceId: string | null;
//   declare amountMain: CreationOptional<string>;
//   declare amountBonus: CreationOptional<string>;
//   declare amountTickets: CreationOptional<number>;
//   // NEW - what the reader reported for THIS specific WIN_TICKETS
//   // event (0: E-ticket, 1: Physical). Only ever meaningful on
//   // ticket_credit rows; every other type just carries the column's
//   // default. Deliberately per-transaction, not read from the
//   // device's own default ticketType setting - the reader sends this
//   // explicitly every time, so we record exactly what it said rather
//   // than assuming from the device's static config.
//   declare ticketType: CreationOptional<0 | 1>;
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
//         "migration_credit",
//       ),
//       allowNull: false,
//     },
//     cardType: {
//       type: DataTypes.ENUM(
//         "customer",
//         "master",
//         "technician",
//         "soft_play_exit",
//         "party",
//       ),
//       allowNull: false,
//       defaultValue: "customer",
//     },
//     deviceId: { type: DataTypes.UUID, allowNull: true },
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
//     ticketType: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 1, // Physical - matches this tenant's real hardware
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

// Device.hasMany(WalletTransaction, {
//   foreignKey: "deviceId",
//   onDelete: "SET NULL",
// });
// WalletTransaction.belongsTo(Device, {
//   foreignKey: "deviceId",
//   onDelete: "SET NULL",
// });
// export default WalletTransaction;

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
import Device from "./device";
import Coupon from "./coupon";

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
    | "migration_credit"
    | "merge_credit"
    // NEW - card balance refund + ticket/bonus/main conversion
    | "balance_refund"
    | "conversion";
  declare cardType: CreationOptional<
    "customer" | "master" | "technician" | "soft_play_exit" | "party"
  >;
  declare deviceId: string | null;
  declare amountMain: CreationOptional<string>;
  declare amountBonus: CreationOptional<string>;
  declare amountTickets: CreationOptional<number>;
  declare ticketType: CreationOptional<0 | 1>;
  declare discountPct: CreationOptional<string>;
  // NEW (Phase A) - which coupon, if any, discounted this sale, and
  // the exact rupee amount it took off. Set together, always both
  // null or both filled - see card.service.ts's recharge()/
  // registerCustomerWithCard(). Never touched by anything else, so a
  // reversal row (type: "reversal") simply has neither.
  declare couponId: string | null;
  declare discountAmount: string | null;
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
        // NEW - card-merge feature: moving 4 of a customer's cards'
        // balances onto one surviving card. Its own type, same reason
        // migration_credit got one - this must never be double-counted
        // as a fresh "recharge" in getRevenue() or any report that
        // sums recharges, since no money changed hands today.
        "merge_credit",
        // NEW - card balance refund + ticket/bonus/main conversion
        "balance_refund",
        "conversion",
      ),
      allowNull: false,
    },
    cardType: {
      type: DataTypes.ENUM(
        "customer",
        "master",
        "technician",
        "soft_play_exit",
        "party",
      ),
      allowNull: false,
      defaultValue: "customer",
    },
    deviceId: { type: DataTypes.UUID, allowNull: true },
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
    ticketType: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
    },
    discountPct: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 0,
    },
    // NEW (Phase A)
    couponId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Coupon, key: "id" },
    },
    discountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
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

Device.hasMany(WalletTransaction, {
  foreignKey: "deviceId",
  onDelete: "SET NULL",
});
WalletTransaction.belongsTo(Device, {
  foreignKey: "deviceId",
  onDelete: "SET NULL",
});

// NEW (Phase A)
Coupon.hasMany(WalletTransaction, {
  foreignKey: "couponId",
  onDelete: "SET NULL",
});
WalletTransaction.belongsTo(Coupon, {
  foreignKey: "couponId",
  onDelete: "SET NULL",
});

export default WalletTransaction;

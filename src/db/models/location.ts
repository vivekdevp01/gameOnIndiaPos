// // // // import {
// // // //   CreationOptional,
// // // //   DataTypes,
// // // //   InferAttributes,
// // // //   InferCreationAttributes,
// // // //   Model,
// // // // } from "sequelize";
// // // // import sequelize from "./sequelize";
// // // // import Tenant from "./tenant";

// // // // class Location extends Model<
// // // //   InferAttributes<Location>,
// // // //   InferCreationAttributes<Location>
// // // // > {
// // // //   declare id: CreationOptional<string>;
// // // //   declare tenantId: string;
// // // //   declare name: string;
// // // //   declare city: string;
// // // //   declare address: string | null;
// // // //   declare status: CreationOptional<"active" | "inactive">;
// // // //   declare phone: string | null;
// // // //   declare gstin: string | null;
// // // //   declare receiptFooterText: string | null;
// // // //   declare receiptTermsText: string | null;
// // // //   declare branchCode: string | null;
// // // //   declare lastReceiptNumber: CreationOptional<number>;
// // // //   declare paperWidthMm: CreationOptional<number>;
// // // //   declare vipThreshold: CreationOptional<string>;
// // // //   declare imageUrl: string | null;
// // // //   // NEW (soft-play chime per branch) - see the
// // // //   // 20261016133000-add-location-soft-play-chime migration.
// // // //   declare softPlayChimeUrl: string | null;
// // // //   declare latitude: string | null;
// // // //   declare longitude: string | null;
// // // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // // //   declare openingDate: string | null;
// // // //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// // // //   // "22:00"). Genuinely separate from marketingStatus above -
// // // //   // marketingStatus is a one-time "has this branch launched yet" flag,
// // // //   // these are the recurring daily timings customers actually need to
// // // //   // know "is it open RIGHT NOW".
// // // //   declare openingTime: string | null;
// // // //   declare closingTime: string | null;
// // // //   // Daily Sale Report (EOD) email settings.
// // // //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// // // //   declare eodEmailEnabled: CreationOptional<boolean>;
// // // //   declare eodEmailSendTime: CreationOptional<string>;
// // // //   declare eodEmailLastSentDate: string | null;
// // // //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// // // //   // recipient list from the email above, but reuses the SAME
// // // //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// // // //   // the one scheduled trigger for this report, not two separate
// // // //   // schedules.
// // // //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// // // //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// // // //    // NEW - false hides this branch from the customer app only (POS unaffected).
// // // //   declare showInCustomerApp: CreationOptional<boolean>;
// // // //   // Cash Drawer Daily Report email settings.
// // // //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// // // //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// // // //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// // // //   declare cashDrawerEmailLastSentDate: string | null;
// // // //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// // // //   // pattern as eodWhatsapp* above.
// // // //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// // // //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// // // //   declare createdAt: CreationOptional<Date>;
// // // //   declare updatedAt: CreationOptional<Date>;
// // // //   declare deletedAt: CreationOptional<Date | null>;
// // // // }

// // // // Location.init(
// // // //   {
// // // //     id: {
// // // //       type: DataTypes.UUID,
// // // //       defaultValue: DataTypes.UUIDV4,
// // // //       primaryKey: true,
// // // //     },
// // // //     tenantId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: {
// // // //         model: Tenant,
// // // //         key: "id",
// // // //       },
// // // //     },
// // // //     name: {
// // // //       type: DataTypes.STRING(150),
// // // //       allowNull: false,
// // // //     },
// // // //     city: {
// // // //       type: DataTypes.STRING(100),
// // // //       allowNull: false,
// // // //     },
// // // //     address: {
// // // //       type: DataTypes.STRING(255),
// // // //       allowNull: true,
// // // //     },
// // // //     status: {
// // // //       type: DataTypes.ENUM("active", "inactive"),
// // // //       allowNull: false,
// // // //       defaultValue: "active",
// // // //     },
// // // //     phone: {
// // // //       type: DataTypes.STRING(20),
// // // //       allowNull: true,
// // // //     },
// // // //     gstin: {
// // // //       type: DataTypes.STRING(20),
// // // //       allowNull: true,
// // // //     },
// // // //     receiptFooterText: {
// // // //       type: DataTypes.STRING(200),
// // // //       allowNull: true,
// // // //     },
// // // //     receiptTermsText: {
// // // //       type: DataTypes.STRING(300),
// // // //       allowNull: true,
// // // //     },
// // // //     branchCode: {
// // // //       type: DataTypes.STRING(10),
// // // //       allowNull: true,
// // // //     },
// // // //     lastReceiptNumber: {
// // // //       type: DataTypes.INTEGER,
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     paperWidthMm: {
// // // //       type: DataTypes.INTEGER,
// // // //       allowNull: false,
// // // //       defaultValue: 80,
// // // //     },
// // // //     vipThreshold: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 10000.0,
// // // //     },
// // // //     imageUrl: {
// // // //       type: DataTypes.STRING(500),
// // // //       allowNull: true,
// // // //     },
// // // //     softPlayChimeUrl: {
// // // //       type: DataTypes.STRING(500),
// // // //       allowNull: true,
// // // //     },
// // // //     latitude: {
// // // //       type: DataTypes.DECIMAL(10, 7),
// // // //       allowNull: true,
// // // //     },
// // // //     longitude: {
// // // //       type: DataTypes.DECIMAL(10, 7),
// // // //       allowNull: true,
// // // //     },
// // // //     marketingStatus: {
// // // //       type: DataTypes.ENUM("open", "coming_soon"),
// // // //       allowNull: false,
// // // //       defaultValue: "open",
// // // //     },
// // // //     openingDate: {
// // // //       type: DataTypes.DATEONLY,
// // // //       allowNull: true,
// // // //     },
// // // //     openingTime: {
// // // //       type: DataTypes.STRING(5),
// // // //       allowNull: true,
// // // //     },
// // // //     closingTime: {
// // // //       type: DataTypes.STRING(5),
// // // //       allowNull: true,
// // // //     },
// // // //     eodEmailRecipients: {
// // // //       type: DataTypes.JSON,
// // // //       allowNull: true,
// // // //     },
// // // //     eodEmailEnabled: {
// // // //       type: DataTypes.BOOLEAN,
// // // //       allowNull: false,
// // // //       defaultValue: false,
// // // //     },
// // // //     eodEmailSendTime: {
// // // //       type: DataTypes.STRING(5),
// // // //       allowNull: false,
// // // //       defaultValue: "23:00",
// // // //     },
// // // //     eodEmailLastSentDate: {
// // // //       type: DataTypes.DATEONLY,
// // // //       allowNull: true,
// // // //     },
// // // //     eodWhatsappNumbers: {
// // // //       type: DataTypes.JSON,
// // // //       allowNull: true,
// // // //     },
// // // //     eodWhatsappEnabled: {
// // // //       type: DataTypes.BOOLEAN,
// // // //       allowNull: false,
// // // //       defaultValue: false,
// // // //     },
// // // //      showInCustomerApp: {
// // // //       type: DataTypes.BOOLEAN,
// // // //       allowNull: false,
// // // //       defaultValue: true,
// // // //       field: "show_in_customer_app",
// // // //     },
// // // //     cashDrawerEmailRecipients: {
// // // //       type: DataTypes.JSON,
// // // //       allowNull: true,
// // // //     },
// // // //     cashDrawerEmailEnabled: {
// // // //       type: DataTypes.BOOLEAN,
// // // //       allowNull: false,
// // // //       defaultValue: false,
// // // //     },
// // // //     cashDrawerEmailSendTime: {
// // // //       type: DataTypes.STRING(5),
// // // //       allowNull: false,
// // // //       defaultValue: "21:00",
// // // //     },
// // // //     cashDrawerEmailLastSentDate: {
// // // //       type: DataTypes.DATEONLY,
// // // //       allowNull: true,
// // // //     },
// // // //     cashDrawerWhatsappNumbers: {
// // // //       type: DataTypes.JSON,
// // // //       allowNull: true,
// // // //     },
// // // //     cashDrawerWhatsappEnabled: {
// // // //       type: DataTypes.BOOLEAN,
// // // //       allowNull: false,
// // // //       defaultValue: false,
// // // //     },
// // // //     createdAt: {
// // // //       type: DataTypes.DATE,
// // // //       defaultValue: DataTypes.NOW,
// // // //     },
// // // //     updatedAt: {
// // // //       type: DataTypes.DATE,
// // // //       defaultValue: DataTypes.NOW,
// // // //     },
// // // //     deletedAt: {
// // // //       type: DataTypes.DATE,
// // // //       defaultValue: null,
// // // //     },
// // // //   },
// // // //   {
// // // //     tableName: "locations",
// // // //     sequelize,
// // // //     underscored: true,
// // // //     timestamps: true,
// // // //   },
// // // // );

// // // // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // // // export default Location;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";

// // // class Location extends Model<
// // //   InferAttributes<Location>,
// // //   InferCreationAttributes<Location>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare name: string;
// // //   declare city: string;
// // //   declare address: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;
// // //   declare phone: string | null;
// // //   declare gstin: string | null;
// // //   declare receiptFooterText: string | null;
// // //   declare receiptTermsText: string | null;
// // //   declare branchCode: string | null;
// // //   declare lastReceiptNumber: CreationOptional<number>;
// // //   declare paperWidthMm: CreationOptional<number>;
// // //   declare vipThreshold: CreationOptional<string>;
// // //   declare themeColor: CreationOptional<string | null>;
// // //   declare imageUrl: string | null;
// // //   // NEW (soft-play chime per branch) - see the
// // //   // 20261016133000-add-location-soft-play-chime migration.
// // //   declare softPlayChimeUrl: string | null;
// // //   declare latitude: string | null;
// // //   declare longitude: string | null;
// // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // //   declare openingDate: string | null;
// // //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// // //   // "22:00"). Genuinely separate from marketingStatus above -
// // //   // marketingStatus is a one-time "has this branch launched yet" flag,
// // //   // these are the recurring daily timings customers actually need to
// // //   // know "is it open RIGHT NOW".
// // //   declare openingTime: string | null;
// // //   declare closingTime: string | null;
// // //   // Daily Sale Report (EOD) email settings.
// // //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// // //   declare eodEmailEnabled: CreationOptional<boolean>;
// // //   declare eodEmailSendTime: CreationOptional<string>;
// // //   declare eodEmailLastSentDate: string | null;
// // //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// // //   // recipient list from the email above, but reuses the SAME
// // //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// // //   // the one scheduled trigger for this report, not two separate
// // //   // schedules.
// // //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// // //   // NEW - false hides this branch from the customer app only (POS unaffected).
// // //   declare showInCustomerApp: CreationOptional<boolean>;
// // //   // Cash Drawer Daily Report email settings.
// // //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// // //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// // //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// // //   declare cashDrawerEmailLastSentDate: string | null;
// // //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// // //   // pattern as eodWhatsapp* above.
// // //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // //   declare deletedAt: CreationOptional<Date | null>;
// // // }

// // // Location.init(
// // //   {
// // //     id: {
// // //       type: DataTypes.UUID,
// // //       defaultValue: DataTypes.UUIDV4,
// // //       primaryKey: true,
// // //     },
// // //     tenantId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: {
// // //         model: Tenant,
// // //         key: "id",
// // //       },
// // //     },
// // //     name: {
// // //       type: DataTypes.STRING(150),
// // //       allowNull: false,
// // //     },
// // //     city: {
// // //       type: DataTypes.STRING(100),
// // //       allowNull: false,
// // //     },
// // //     address: {
// // //       type: DataTypes.STRING(255),
// // //       allowNull: true,
// // //     },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     phone: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     gstin: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     receiptFooterText: {
// // //       type: DataTypes.STRING(200),
// // //       allowNull: true,
// // //     },
// // //     receiptTermsText: {
// // //       type: DataTypes.STRING(300),
// // //       allowNull: true,
// // //     },
// // //     branchCode: {
// // //       type: DataTypes.STRING(10),
// // //       allowNull: true,
// // //     },
// // //     lastReceiptNumber: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     paperWidthMm: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 80,
// // //     },
// // //     vipThreshold: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 10000.0,
// // //     },
// // //     themeColor: {
// // //       type: DataTypes.STRING(7),
// // //       allowNull: true,
// // //       defaultValue: null,
// // //     },
// // //     imageUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     softPlayChimeUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     latitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     longitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     marketingStatus: {
// // //       type: DataTypes.ENUM("open", "coming_soon"),
// // //       allowNull: false,
// // //       defaultValue: "open",
// // //     },
// // //     openingDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     openingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     closingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     eodEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     eodEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "23:00",
// // //     },
// // //     eodEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     showInCustomerApp: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: true,
// // //       field: "show_in_customer_app",
// // //     },
// // //     cashDrawerEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     cashDrawerEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "21:00",
// // //     },
// // //     cashDrawerEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     createdAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     updatedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     deletedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: null,
// // //     },
// // //   },
// // //   {
// // //     tableName: "locations",
// // //     sequelize,
// // //     underscored: true,
// // //     timestamps: true,
// // //   },
// // // );

// // // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // // export default Location;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";

// // // class Location extends Model<
// // //   InferAttributes<Location>,
// // //   InferCreationAttributes<Location>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare name: string;
// // //   declare city: string;
// // //   declare address: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;
// // //   declare phone: string | null;
// // //   declare gstin: string | null;
// // //   declare receiptFooterText: string | null;
// // //   declare receiptTermsText: string | null;
// // //   declare branchCode: string | null;
// // //   declare lastReceiptNumber: CreationOptional<number>;
// // //   declare paperWidthMm: CreationOptional<number>;
// // //   declare vipThreshold: CreationOptional<string>;
// // //   declare imageUrl: string | null;
// // //   // NEW (soft-play chime per branch) - see the
// // //   // 20261016133000-add-location-soft-play-chime migration.
// // //   declare softPlayChimeUrl: string | null;
// // //   declare latitude: string | null;
// // //   declare longitude: string | null;
// // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // //   declare openingDate: string | null;
// // //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// // //   // "22:00"). Genuinely separate from marketingStatus above -
// // //   // marketingStatus is a one-time "has this branch launched yet" flag,
// // //   // these are the recurring daily timings customers actually need to
// // //   // know "is it open RIGHT NOW".
// // //   declare openingTime: string | null;
// // //   declare closingTime: string | null;
// // //   // Daily Sale Report (EOD) email settings.
// // //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// // //   declare eodEmailEnabled: CreationOptional<boolean>;
// // //   declare eodEmailSendTime: CreationOptional<string>;
// // //   declare eodEmailLastSentDate: string | null;
// // //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// // //   // recipient list from the email above, but reuses the SAME
// // //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// // //   // the one scheduled trigger for this report, not two separate
// // //   // schedules.
// // //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// // //    // NEW - false hides this branch from the customer app only (POS unaffected).
// // //   declare showInCustomerApp: CreationOptional<boolean>;
// // //   // Cash Drawer Daily Report email settings.
// // //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// // //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// // //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// // //   declare cashDrawerEmailLastSentDate: string | null;
// // //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// // //   // pattern as eodWhatsapp* above.
// // //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // //   declare deletedAt: CreationOptional<Date | null>;
// // // }

// // // Location.init(
// // //   {
// // //     id: {
// // //       type: DataTypes.UUID,
// // //       defaultValue: DataTypes.UUIDV4,
// // //       primaryKey: true,
// // //     },
// // //     tenantId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: {
// // //         model: Tenant,
// // //         key: "id",
// // //       },
// // //     },
// // //     name: {
// // //       type: DataTypes.STRING(150),
// // //       allowNull: false,
// // //     },
// // //     city: {
// // //       type: DataTypes.STRING(100),
// // //       allowNull: false,
// // //     },
// // //     address: {
// // //       type: DataTypes.STRING(255),
// // //       allowNull: true,
// // //     },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     phone: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     gstin: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     receiptFooterText: {
// // //       type: DataTypes.STRING(200),
// // //       allowNull: true,
// // //     },
// // //     receiptTermsText: {
// // //       type: DataTypes.STRING(300),
// // //       allowNull: true,
// // //     },
// // //     branchCode: {
// // //       type: DataTypes.STRING(10),
// // //       allowNull: true,
// // //     },
// // //     lastReceiptNumber: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     paperWidthMm: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 80,
// // //     },
// // //     vipThreshold: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 10000.0,
// // //     },
// // //     imageUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     softPlayChimeUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     latitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     longitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     marketingStatus: {
// // //       type: DataTypes.ENUM("open", "coming_soon"),
// // //       allowNull: false,
// // //       defaultValue: "open",
// // //     },
// // //     openingDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     openingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     closingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     eodEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     eodEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "23:00",
// // //     },
// // //     eodEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //      showInCustomerApp: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: true,
// // //       field: "show_in_customer_app",
// // //     },
// // //     cashDrawerEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     cashDrawerEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "21:00",
// // //     },
// // //     cashDrawerEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     createdAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     updatedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     deletedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: null,
// // //     },
// // //   },
// // //   {
// // //     tableName: "locations",
// // //     sequelize,
// // //     underscored: true,
// // //     timestamps: true,
// // //   },
// // // );

// // // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // // export default Location;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;
// //   declare paperWidthMm: CreationOptional<number>;
// //   declare vipThreshold: CreationOptional<string>;
// //   // Branch-wide VIP discount in percent (e.g. 5 = VIP pays 95% of the regular
// //   // price). NULL / 0 = VIP is switched off for this branch.
// //   declare vipDiscountPercent: CreationOptional<string | null>;
// //   declare themeColor: CreationOptional<string | null>;
// //   declare imageUrl: string | null;
// //   // NEW (soft-play chime per branch) - see the
// //   // 20261016133000-add-location-soft-play-chime migration.
// //   declare softPlayChimeUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// //   // "22:00"). Genuinely separate from marketingStatus above -
// //   // marketingStatus is a one-time "has this branch launched yet" flag,
// //   // these are the recurring daily timings customers actually need to
// //   // know "is it open RIGHT NOW".
// //   declare openingTime: string | null;
// //   declare closingTime: string | null;
// //   // Daily Sale Report (EOD) email settings.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null;
// //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// //   // recipient list from the email above, but reuses the SAME
// //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// //   // the one scheduled trigger for this report, not two separate
// //   // schedules.
// //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// //   // NEW - false hides this branch from the customer app only (POS unaffected).
// //   declare showInCustomerApp: CreationOptional<boolean>;
// //   // Cash Drawer Daily Report email settings.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
// //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// //   // pattern as eodWhatsapp* above.
// //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
// //     },
// //     vipThreshold: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 10000.0,
// //     },
// //     vipDiscountPercent: {
// //       type: DataTypes.DECIMAL(5, 2),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     themeColor: {
// //       type: DataTypes.STRING(7),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     imageUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     softPlayChimeUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     latitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     longitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     marketingStatus: {
// //       type: DataTypes.ENUM("open", "coming_soon"),
// //       allowNull: false,
// //       defaultValue: "open",
// //     },
// //     openingDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     openingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     closingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     eodEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     eodEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "23:00",
// //     },
// //     eodEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     eodWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     showInCustomerApp: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //       field: "show_in_customer_app",
// //     },
// //     cashDrawerEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     cashDrawerEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "21:00",
// //     },
// //     cashDrawerEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";

// // // class Location extends Model<
// // //   InferAttributes<Location>,
// // //   InferCreationAttributes<Location>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare name: string;
// // //   declare city: string;
// // //   declare address: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;
// // //   declare phone: string | null;
// // //   declare gstin: string | null;
// // //   declare receiptFooterText: string | null;
// // //   declare receiptTermsText: string | null;
// // //   declare branchCode: string | null;
// // //   declare lastReceiptNumber: CreationOptional<number>;
// // //   declare paperWidthMm: CreationOptional<number>;
// // //   declare vipThreshold: CreationOptional<string>;
// // //   declare imageUrl: string | null;
// // //   // NEW (soft-play chime per branch) - see the
// // //   // 20261016133000-add-location-soft-play-chime migration.
// // //   declare softPlayChimeUrl: string | null;
// // //   declare latitude: string | null;
// // //   declare longitude: string | null;
// // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // //   declare openingDate: string | null;
// // //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// // //   // "22:00"). Genuinely separate from marketingStatus above -
// // //   // marketingStatus is a one-time "has this branch launched yet" flag,
// // //   // these are the recurring daily timings customers actually need to
// // //   // know "is it open RIGHT NOW".
// // //   declare openingTime: string | null;
// // //   declare closingTime: string | null;
// // //   // Daily Sale Report (EOD) email settings.
// // //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// // //   declare eodEmailEnabled: CreationOptional<boolean>;
// // //   declare eodEmailSendTime: CreationOptional<string>;
// // //   declare eodEmailLastSentDate: string | null;
// // //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// // //   // recipient list from the email above, but reuses the SAME
// // //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// // //   // the one scheduled trigger for this report, not two separate
// // //   // schedules.
// // //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// // //    // NEW - false hides this branch from the customer app only (POS unaffected).
// // //   declare showInCustomerApp: CreationOptional<boolean>;
// // //   // Cash Drawer Daily Report email settings.
// // //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// // //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// // //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// // //   declare cashDrawerEmailLastSentDate: string | null;
// // //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// // //   // pattern as eodWhatsapp* above.
// // //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // //   declare deletedAt: CreationOptional<Date | null>;
// // // }

// // // Location.init(
// // //   {
// // //     id: {
// // //       type: DataTypes.UUID,
// // //       defaultValue: DataTypes.UUIDV4,
// // //       primaryKey: true,
// // //     },
// // //     tenantId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: {
// // //         model: Tenant,
// // //         key: "id",
// // //       },
// // //     },
// // //     name: {
// // //       type: DataTypes.STRING(150),
// // //       allowNull: false,
// // //     },
// // //     city: {
// // //       type: DataTypes.STRING(100),
// // //       allowNull: false,
// // //     },
// // //     address: {
// // //       type: DataTypes.STRING(255),
// // //       allowNull: true,
// // //     },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     phone: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     gstin: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     receiptFooterText: {
// // //       type: DataTypes.STRING(200),
// // //       allowNull: true,
// // //     },
// // //     receiptTermsText: {
// // //       type: DataTypes.STRING(300),
// // //       allowNull: true,
// // //     },
// // //     branchCode: {
// // //       type: DataTypes.STRING(10),
// // //       allowNull: true,
// // //     },
// // //     lastReceiptNumber: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     paperWidthMm: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 80,
// // //     },
// // //     vipThreshold: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 10000.0,
// // //     },
// // //     imageUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     softPlayChimeUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     latitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     longitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     marketingStatus: {
// // //       type: DataTypes.ENUM("open", "coming_soon"),
// // //       allowNull: false,
// // //       defaultValue: "open",
// // //     },
// // //     openingDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     openingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     closingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     eodEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     eodEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "23:00",
// // //     },
// // //     eodEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //      showInCustomerApp: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: true,
// // //       field: "show_in_customer_app",
// // //     },
// // //     cashDrawerEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     cashDrawerEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "21:00",
// // //     },
// // //     cashDrawerEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     createdAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     updatedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     deletedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: null,
// // //     },
// // //   },
// // //   {
// // //     tableName: "locations",
// // //     sequelize,
// // //     underscored: true,
// // //     timestamps: true,
// // //   },
// // // );

// // // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // // export default Location;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;
// //   declare paperWidthMm: CreationOptional<number>;
// //   declare vipThreshold: CreationOptional<string>;
// //   declare themeColor: CreationOptional<string | null>;
// //   declare imageUrl: string | null;
// //   // NEW (soft-play chime per branch) - see the
// //   // 20261016133000-add-location-soft-play-chime migration.
// //   declare softPlayChimeUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// //   // "22:00"). Genuinely separate from marketingStatus above -
// //   // marketingStatus is a one-time "has this branch launched yet" flag,
// //   // these are the recurring daily timings customers actually need to
// //   // know "is it open RIGHT NOW".
// //   declare openingTime: string | null;
// //   declare closingTime: string | null;
// //   // Daily Sale Report (EOD) email settings.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null;
// //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// //   // recipient list from the email above, but reuses the SAME
// //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// //   // the one scheduled trigger for this report, not two separate
// //   // schedules.
// //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// //   // NEW - false hides this branch from the customer app only (POS unaffected).
// //   declare showInCustomerApp: CreationOptional<boolean>;
// //   // Cash Drawer Daily Report email settings.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
// //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// //   // pattern as eodWhatsapp* above.
// //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
// //     },
// //     vipThreshold: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 10000.0,
// //     },
// //     themeColor: {
// //       type: DataTypes.STRING(7),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     imageUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     softPlayChimeUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     latitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     longitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     marketingStatus: {
// //       type: DataTypes.ENUM("open", "coming_soon"),
// //       allowNull: false,
// //       defaultValue: "open",
// //     },
// //     openingDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     openingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     closingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     eodEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     eodEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "23:00",
// //     },
// //     eodEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     eodWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     showInCustomerApp: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //       field: "show_in_customer_app",
// //     },
// //     cashDrawerEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     cashDrawerEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "21:00",
// //     },
// //     cashDrawerEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;
// //   declare paperWidthMm: CreationOptional<number>;
// //   declare vipThreshold: CreationOptional<string>;
// //   declare imageUrl: string | null;
// //   // NEW (soft-play chime per branch) - see the
// //   // 20261016133000-add-location-soft-play-chime migration.
// //   declare softPlayChimeUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// //   // "22:00"). Genuinely separate from marketingStatus above -
// //   // marketingStatus is a one-time "has this branch launched yet" flag,
// //   // these are the recurring daily timings customers actually need to
// //   // know "is it open RIGHT NOW".
// //   declare openingTime: string | null;
// //   declare closingTime: string | null;
// //   // Daily Sale Report (EOD) email settings.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null;
// //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// //   // recipient list from the email above, but reuses the SAME
// //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// //   // the one scheduled trigger for this report, not two separate
// //   // schedules.
// //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// //    // NEW - false hides this branch from the customer app only (POS unaffected).
// //   declare showInCustomerApp: CreationOptional<boolean>;
// //   // Cash Drawer Daily Report email settings.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
// //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// //   // pattern as eodWhatsapp* above.
// //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
// //     },
// //     vipThreshold: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 10000.0,
// //     },
// //     imageUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     softPlayChimeUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     latitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     longitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     marketingStatus: {
// //       type: DataTypes.ENUM("open", "coming_soon"),
// //       allowNull: false,
// //       defaultValue: "open",
// //     },
// //     openingDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     openingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     closingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     eodEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     eodEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "23:00",
// //     },
// //     eodEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     eodWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //      showInCustomerApp: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //       field: "show_in_customer_app",
// //     },
// //     cashDrawerEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     cashDrawerEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "21:00",
// //     },
// //     cashDrawerEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class Location extends Model<
//   InferAttributes<Location>,
//   InferCreationAttributes<Location>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare name: string;
//   declare city: string;
//   declare address: string | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare phone: string | null;
//   declare gstin: string | null;
//   declare receiptFooterText: string | null;
//   declare receiptTermsText: string | null;
//   declare branchCode: string | null;
//   declare lastReceiptNumber: CreationOptional<number>;
//   declare paperWidthMm: CreationOptional<number>;
//   declare vipThreshold: CreationOptional<string>;
//   // Branch-wide VIP discount in percent (e.g. 5 = VIP pays 95% of the regular
//   // price). NULL / 0 = VIP is switched off for this branch.
//   declare vipDiscountPercent: CreationOptional<string | null>;
//   declare themeColor: CreationOptional<string | null>;
//   declare imageUrl: string | null;
//   // NEW (soft-play chime per branch) - see the
//   // 20261016133000-add-location-soft-play-chime migration.
//   declare softPlayChimeUrl: string | null;
//   // NEW (soft-play time per branch) - see the
//   // 20261210000000-add-location-soft-play-default migration. NULL = no branch
//   // default (the reader's own setting, else 60 minutes, is used as before).
//   declare softPlayDefaultMinutes: number | null;
//   declare latitude: string | null;
//   declare longitude: string | null;
//   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
//   declare openingDate: string | null;
//   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
//   // "22:00"). Genuinely separate from marketingStatus above -
//   // marketingStatus is a one-time "has this branch launched yet" flag,
//   // these are the recurring daily timings customers actually need to
//   // know "is it open RIGHT NOW".
//   declare openingTime: string | null;
//   declare closingTime: string | null;
//   // Daily Sale Report (EOD) email settings.
//   declare eodEmailRecipients: CreationOptional<string[] | null>;
//   declare eodEmailEnabled: CreationOptional<boolean>;
//   declare eodEmailSendTime: CreationOptional<string>;
//   declare eodEmailLastSentDate: string | null;
//   // NEW - EOD WhatsApp settings. Independent on/off switch and
//   // recipient list from the email above, but reuses the SAME
//   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
//   // the one scheduled trigger for this report, not two separate
//   // schedules.
//   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
//   declare eodWhatsappEnabled: CreationOptional<boolean>;
//   // NEW - false hides this branch from the customer app only (POS unaffected).
//   declare showInCustomerApp: CreationOptional<boolean>;
//   // Cash Drawer Daily Report email settings.
//   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
//   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
//   declare cashDrawerEmailSendTime: CreationOptional<string>;
//   declare cashDrawerEmailLastSentDate: string | null;
//   // NEW - Cash Drawer WhatsApp settings, same independent-channel
//   // pattern as eodWhatsapp* above.
//   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
//   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Location.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     city: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//     },
//     address: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     receiptFooterText: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     receiptTermsText: {
//       type: DataTypes.STRING(300),
//       allowNull: true,
//     },
//     branchCode: {
//       type: DataTypes.STRING(10),
//       allowNull: true,
//     },
//     lastReceiptNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     paperWidthMm: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 80,
//     },
//     vipThreshold: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 10000.0,
//     },
//     vipDiscountPercent: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     themeColor: {
//       type: DataTypes.STRING(7),
//       allowNull: true,
//       defaultValue: null,
//     },
//     imageUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     softPlayChimeUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     softPlayDefaultMinutes: {
//       type: DataTypes.INTEGER,
//       allowNull: true,
//       defaultValue: null,
//     },
//     latitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     longitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     marketingStatus: {
//       type: DataTypes.ENUM("open", "coming_soon"),
//       allowNull: false,
//       defaultValue: "open",
//     },
//     openingDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     openingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     closingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     eodEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     eodEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "23:00",
//     },
//     eodEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     eodWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     showInCustomerApp: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//       field: "show_in_customer_app",
//     },
//     cashDrawerEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     cashDrawerEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "21:00",
//     },
//     cashDrawerEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     cashDrawerWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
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
//     tableName: "locations",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// export default Location;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";

// // // class Location extends Model<
// // //   InferAttributes<Location>,
// // //   InferCreationAttributes<Location>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare name: string;
// // //   declare city: string;
// // //   declare address: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;
// // //   declare phone: string | null;
// // //   declare gstin: string | null;
// // //   declare receiptFooterText: string | null;
// // //   declare receiptTermsText: string | null;
// // //   declare branchCode: string | null;
// // //   declare lastReceiptNumber: CreationOptional<number>;
// // //   declare paperWidthMm: CreationOptional<number>;
// // //   declare vipThreshold: CreationOptional<string>;
// // //   declare imageUrl: string | null;
// // //   // NEW (soft-play chime per branch) - see the
// // //   // 20261016133000-add-location-soft-play-chime migration.
// // //   declare softPlayChimeUrl: string | null;
// // //   declare latitude: string | null;
// // //   declare longitude: string | null;
// // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // //   declare openingDate: string | null;
// // //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// // //   // "22:00"). Genuinely separate from marketingStatus above -
// // //   // marketingStatus is a one-time "has this branch launched yet" flag,
// // //   // these are the recurring daily timings customers actually need to
// // //   // know "is it open RIGHT NOW".
// // //   declare openingTime: string | null;
// // //   declare closingTime: string | null;
// // //   // Daily Sale Report (EOD) email settings.
// // //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// // //   declare eodEmailEnabled: CreationOptional<boolean>;
// // //   declare eodEmailSendTime: CreationOptional<string>;
// // //   declare eodEmailLastSentDate: string | null;
// // //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// // //   // recipient list from the email above, but reuses the SAME
// // //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// // //   // the one scheduled trigger for this report, not two separate
// // //   // schedules.
// // //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// // //    // NEW - false hides this branch from the customer app only (POS unaffected).
// // //   declare showInCustomerApp: CreationOptional<boolean>;
// // //   // Cash Drawer Daily Report email settings.
// // //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// // //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// // //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// // //   declare cashDrawerEmailLastSentDate: string | null;
// // //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// // //   // pattern as eodWhatsapp* above.
// // //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// // //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // //   declare deletedAt: CreationOptional<Date | null>;
// // // }

// // // Location.init(
// // //   {
// // //     id: {
// // //       type: DataTypes.UUID,
// // //       defaultValue: DataTypes.UUIDV4,
// // //       primaryKey: true,
// // //     },
// // //     tenantId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: {
// // //         model: Tenant,
// // //         key: "id",
// // //       },
// // //     },
// // //     name: {
// // //       type: DataTypes.STRING(150),
// // //       allowNull: false,
// // //     },
// // //     city: {
// // //       type: DataTypes.STRING(100),
// // //       allowNull: false,
// // //     },
// // //     address: {
// // //       type: DataTypes.STRING(255),
// // //       allowNull: true,
// // //     },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     phone: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     gstin: {
// // //       type: DataTypes.STRING(20),
// // //       allowNull: true,
// // //     },
// // //     receiptFooterText: {
// // //       type: DataTypes.STRING(200),
// // //       allowNull: true,
// // //     },
// // //     receiptTermsText: {
// // //       type: DataTypes.STRING(300),
// // //       allowNull: true,
// // //     },
// // //     branchCode: {
// // //       type: DataTypes.STRING(10),
// // //       allowNull: true,
// // //     },
// // //     lastReceiptNumber: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     paperWidthMm: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 80,
// // //     },
// // //     vipThreshold: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 10000.0,
// // //     },
// // //     imageUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     softPlayChimeUrl: {
// // //       type: DataTypes.STRING(500),
// // //       allowNull: true,
// // //     },
// // //     latitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     longitude: {
// // //       type: DataTypes.DECIMAL(10, 7),
// // //       allowNull: true,
// // //     },
// // //     marketingStatus: {
// // //       type: DataTypes.ENUM("open", "coming_soon"),
// // //       allowNull: false,
// // //       defaultValue: "open",
// // //     },
// // //     openingDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     openingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     closingTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: true,
// // //     },
// // //     eodEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     eodEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "23:00",
// // //     },
// // //     eodEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     eodWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //      showInCustomerApp: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: true,
// // //       field: "show_in_customer_app",
// // //     },
// // //     cashDrawerEmailRecipients: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerEmailEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     cashDrawerEmailSendTime: {
// // //       type: DataTypes.STRING(5),
// // //       allowNull: false,
// // //       defaultValue: "21:00",
// // //     },
// // //     cashDrawerEmailLastSentDate: {
// // //       type: DataTypes.DATEONLY,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappNumbers: {
// // //       type: DataTypes.JSON,
// // //       allowNull: true,
// // //     },
// // //     cashDrawerWhatsappEnabled: {
// // //       type: DataTypes.BOOLEAN,
// // //       allowNull: false,
// // //       defaultValue: false,
// // //     },
// // //     createdAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     updatedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: DataTypes.NOW,
// // //     },
// // //     deletedAt: {
// // //       type: DataTypes.DATE,
// // //       defaultValue: null,
// // //     },
// // //   },
// // //   {
// // //     tableName: "locations",
// // //     sequelize,
// // //     underscored: true,
// // //     timestamps: true,
// // //   },
// // // );

// // // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // // export default Location;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;
// //   declare paperWidthMm: CreationOptional<number>;
// //   declare vipThreshold: CreationOptional<string>;
// //   declare themeColor: CreationOptional<string | null>;
// //   declare imageUrl: string | null;
// //   // NEW (soft-play chime per branch) - see the
// //   // 20261016133000-add-location-soft-play-chime migration.
// //   declare softPlayChimeUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// //   // "22:00"). Genuinely separate from marketingStatus above -
// //   // marketingStatus is a one-time "has this branch launched yet" flag,
// //   // these are the recurring daily timings customers actually need to
// //   // know "is it open RIGHT NOW".
// //   declare openingTime: string | null;
// //   declare closingTime: string | null;
// //   // Daily Sale Report (EOD) email settings.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null;
// //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// //   // recipient list from the email above, but reuses the SAME
// //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// //   // the one scheduled trigger for this report, not two separate
// //   // schedules.
// //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// //   // NEW - false hides this branch from the customer app only (POS unaffected).
// //   declare showInCustomerApp: CreationOptional<boolean>;
// //   // Cash Drawer Daily Report email settings.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
// //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// //   // pattern as eodWhatsapp* above.
// //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
// //     },
// //     vipThreshold: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 10000.0,
// //     },
// //     themeColor: {
// //       type: DataTypes.STRING(7),
// //       allowNull: true,
// //       defaultValue: null,
// //     },
// //     imageUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     softPlayChimeUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     latitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     longitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     marketingStatus: {
// //       type: DataTypes.ENUM("open", "coming_soon"),
// //       allowNull: false,
// //       defaultValue: "open",
// //     },
// //     openingDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     openingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     closingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     eodEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     eodEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "23:00",
// //     },
// //     eodEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     eodWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     showInCustomerApp: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //       field: "show_in_customer_app",
// //     },
// //     cashDrawerEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     cashDrawerEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "21:00",
// //     },
// //     cashDrawerEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;
// //   declare paperWidthMm: CreationOptional<number>;
// //   declare vipThreshold: CreationOptional<string>;
// //   declare imageUrl: string | null;
// //   // NEW (soft-play chime per branch) - see the
// //   // 20261016133000-add-location-soft-play-chime migration.
// //   declare softPlayChimeUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// //   // "22:00"). Genuinely separate from marketingStatus above -
// //   // marketingStatus is a one-time "has this branch launched yet" flag,
// //   // these are the recurring daily timings customers actually need to
// //   // know "is it open RIGHT NOW".
// //   declare openingTime: string | null;
// //   declare closingTime: string | null;
// //   // Daily Sale Report (EOD) email settings.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null;
// //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// //   // recipient list from the email above, but reuses the SAME
// //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// //   // the one scheduled trigger for this report, not two separate
// //   // schedules.
// //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// //    // NEW - false hides this branch from the customer app only (POS unaffected).
// //   declare showInCustomerApp: CreationOptional<boolean>;
// //   // Cash Drawer Daily Report email settings.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
// //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// //   // pattern as eodWhatsapp* above.
// //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
// //     },
// //     vipThreshold: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 10000.0,
// //     },
// //     imageUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     softPlayChimeUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     latitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     longitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     marketingStatus: {
// //       type: DataTypes.ENUM("open", "coming_soon"),
// //       allowNull: false,
// //       defaultValue: "open",
// //     },
// //     openingDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     openingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     closingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     eodEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     eodEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "23:00",
// //     },
// //     eodEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     eodWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //      showInCustomerApp: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //       field: "show_in_customer_app",
// //     },
// //     cashDrawerEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     cashDrawerEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "21:00",
// //     },
// //     cashDrawerEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class Location extends Model<
//   InferAttributes<Location>,
//   InferCreationAttributes<Location>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare name: string;
//   declare city: string;
//   declare address: string | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare phone: string | null;
//   declare gstin: string | null;
//   declare receiptFooterText: string | null;
//   declare receiptTermsText: string | null;
//   declare branchCode: string | null;
//   declare lastReceiptNumber: CreationOptional<number>;
//   declare paperWidthMm: CreationOptional<number>;
//   declare vipThreshold: CreationOptional<string>;
//   // Branch-wide VIP discount in percent (e.g. 5 = VIP pays 95% of the regular
//   // price). NULL / 0 = VIP is switched off for this branch.
//   declare vipDiscountPercent: CreationOptional<string | null>;
//   declare themeColor: CreationOptional<string | null>;
//   declare imageUrl: string | null;
//   // NEW (soft-play chime per branch) - see the
//   // 20261016133000-add-location-soft-play-chime migration.
//   declare softPlayChimeUrl: string | null;
//   declare latitude: string | null;
//   declare longitude: string | null;
//   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
//   declare openingDate: string | null;
//   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
//   // "22:00"). Genuinely separate from marketingStatus above -
//   // marketingStatus is a one-time "has this branch launched yet" flag,
//   // these are the recurring daily timings customers actually need to
//   // know "is it open RIGHT NOW".
//   declare openingTime: string | null;
//   declare closingTime: string | null;
//   // Daily Sale Report (EOD) email settings.
//   declare eodEmailRecipients: CreationOptional<string[] | null>;
//   declare eodEmailEnabled: CreationOptional<boolean>;
//   declare eodEmailSendTime: CreationOptional<string>;
//   declare eodEmailLastSentDate: string | null;
//   // NEW - EOD WhatsApp settings. Independent on/off switch and
//   // recipient list from the email above, but reuses the SAME
//   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
//   // the one scheduled trigger for this report, not two separate
//   // schedules.
//   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
//   declare eodWhatsappEnabled: CreationOptional<boolean>;
//   // NEW - false hides this branch from the customer app only (POS unaffected).
//   declare showInCustomerApp: CreationOptional<boolean>;
//   // Cash Drawer Daily Report email settings.
//   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
//   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
//   declare cashDrawerEmailSendTime: CreationOptional<string>;
//   declare cashDrawerEmailLastSentDate: string | null;
//   // NEW - Cash Drawer WhatsApp settings, same independent-channel
//   // pattern as eodWhatsapp* above.
//   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
//   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Location.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     city: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//     },
//     address: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     receiptFooterText: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     receiptTermsText: {
//       type: DataTypes.STRING(300),
//       allowNull: true,
//     },
//     branchCode: {
//       type: DataTypes.STRING(10),
//       allowNull: true,
//     },
//     lastReceiptNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     paperWidthMm: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 80,
//     },
//     vipThreshold: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 10000.0,
//     },
//     vipDiscountPercent: {
//       type: DataTypes.DECIMAL(5, 2),
//       allowNull: true,
//       defaultValue: null,
//     },
//     themeColor: {
//       type: DataTypes.STRING(7),
//       allowNull: true,
//       defaultValue: null,
//     },
//     imageUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     softPlayChimeUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     latitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     longitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     marketingStatus: {
//       type: DataTypes.ENUM("open", "coming_soon"),
//       allowNull: false,
//       defaultValue: "open",
//     },
//     openingDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     openingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     closingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     eodEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     eodEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "23:00",
//     },
//     eodEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     eodWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     showInCustomerApp: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//       field: "show_in_customer_app",
//     },
//     cashDrawerEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     cashDrawerEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "21:00",
//     },
//     cashDrawerEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     cashDrawerWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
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
//     tableName: "locations",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// export default Location;

// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;
// //   declare paperWidthMm: CreationOptional<number>;
// //   declare vipThreshold: CreationOptional<string>;
// //   declare imageUrl: string | null;
// //   // NEW (soft-play chime per branch) - see the
// //   // 20261016133000-add-location-soft-play-chime migration.
// //   declare softPlayChimeUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
// //   // "22:00"). Genuinely separate from marketingStatus above -
// //   // marketingStatus is a one-time "has this branch launched yet" flag,
// //   // these are the recurring daily timings customers actually need to
// //   // know "is it open RIGHT NOW".
// //   declare openingTime: string | null;
// //   declare closingTime: string | null;
// //   // Daily Sale Report (EOD) email settings.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null;
// //   // NEW - EOD WhatsApp settings. Independent on/off switch and
// //   // recipient list from the email above, but reuses the SAME
// //   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
// //   // the one scheduled trigger for this report, not two separate
// //   // schedules.
// //   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare eodWhatsappEnabled: CreationOptional<boolean>;
// //    // NEW - false hides this branch from the customer app only (POS unaffected).
// //   declare showInCustomerApp: CreationOptional<boolean>;
// //   // Cash Drawer Daily Report email settings.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
// //   // NEW - Cash Drawer WhatsApp settings, same independent-channel
// //   // pattern as eodWhatsapp* above.
// //   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
// //   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
// //     },
// //     vipThreshold: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 10000.0,
// //     },
// //     imageUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     softPlayChimeUrl: {
// //       type: DataTypes.STRING(500),
// //       allowNull: true,
// //     },
// //     latitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     longitude: {
// //       type: DataTypes.DECIMAL(10, 7),
// //       allowNull: true,
// //     },
// //     marketingStatus: {
// //       type: DataTypes.ENUM("open", "coming_soon"),
// //       allowNull: false,
// //       defaultValue: "open",
// //     },
// //     openingDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     openingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     closingTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: true,
// //     },
// //     eodEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     eodEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "23:00",
// //     },
// //     eodEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     eodWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     eodWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //      showInCustomerApp: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //       field: "show_in_customer_app",
// //     },
// //     cashDrawerEmailRecipients: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerEmailEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     cashDrawerEmailSendTime: {
// //       type: DataTypes.STRING(5),
// //       allowNull: false,
// //       defaultValue: "21:00",
// //     },
// //     cashDrawerEmailLastSentDate: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappNumbers: {
// //       type: DataTypes.JSON,
// //       allowNull: true,
// //     },
// //     cashDrawerWhatsappEnabled: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class Location extends Model<
//   InferAttributes<Location>,
//   InferCreationAttributes<Location>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare name: string;
//   declare city: string;
//   declare address: string | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare phone: string | null;
//   declare gstin: string | null;
//   declare receiptFooterText: string | null;
//   declare receiptTermsText: string | null;
//   declare branchCode: string | null;
//   declare lastReceiptNumber: CreationOptional<number>;
//   declare paperWidthMm: CreationOptional<number>;
//   declare vipThreshold: CreationOptional<string>;
//   declare themeColor: CreationOptional<string | null>;
//   declare imageUrl: string | null;
//   // NEW (soft-play chime per branch) - see the
//   // 20261016133000-add-location-soft-play-chime migration.
//   declare softPlayChimeUrl: string | null;
//   declare latitude: string | null;
//   declare longitude: string | null;
//   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
//   declare openingDate: string | null;
//   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
//   // "22:00"). Genuinely separate from marketingStatus above -
//   // marketingStatus is a one-time "has this branch launched yet" flag,
//   // these are the recurring daily timings customers actually need to
//   // know "is it open RIGHT NOW".
//   declare openingTime: string | null;
//   declare closingTime: string | null;
//   // Daily Sale Report (EOD) email settings.
//   declare eodEmailRecipients: CreationOptional<string[] | null>;
//   declare eodEmailEnabled: CreationOptional<boolean>;
//   declare eodEmailSendTime: CreationOptional<string>;
//   declare eodEmailLastSentDate: string | null;
//   // NEW - EOD WhatsApp settings. Independent on/off switch and
//   // recipient list from the email above, but reuses the SAME
//   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
//   // the one scheduled trigger for this report, not two separate
//   // schedules.
//   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
//   declare eodWhatsappEnabled: CreationOptional<boolean>;
//   // NEW - false hides this branch from the customer app only (POS unaffected).
//   declare showInCustomerApp: CreationOptional<boolean>;
//   // Cash Drawer Daily Report email settings.
//   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
//   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
//   declare cashDrawerEmailSendTime: CreationOptional<string>;
//   declare cashDrawerEmailLastSentDate: string | null;
//   // NEW - Cash Drawer WhatsApp settings, same independent-channel
//   // pattern as eodWhatsapp* above.
//   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
//   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Location.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     city: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//     },
//     address: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     receiptFooterText: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     receiptTermsText: {
//       type: DataTypes.STRING(300),
//       allowNull: true,
//     },
//     branchCode: {
//       type: DataTypes.STRING(10),
//       allowNull: true,
//     },
//     lastReceiptNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     paperWidthMm: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 80,
//     },
//     vipThreshold: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 10000.0,
//     },
//     themeColor: {
//       type: DataTypes.STRING(7),
//       allowNull: true,
//       defaultValue: null,
//     },
//     imageUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     softPlayChimeUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     latitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     longitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     marketingStatus: {
//       type: DataTypes.ENUM("open", "coming_soon"),
//       allowNull: false,
//       defaultValue: "open",
//     },
//     openingDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     openingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     closingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     eodEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     eodEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "23:00",
//     },
//     eodEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     eodWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     showInCustomerApp: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//       field: "show_in_customer_app",
//     },
//     cashDrawerEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     cashDrawerEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "21:00",
//     },
//     cashDrawerEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     cashDrawerWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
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
//     tableName: "locations",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// export default Location;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class Location extends Model<
//   InferAttributes<Location>,
//   InferCreationAttributes<Location>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare name: string;
//   declare city: string;
//   declare address: string | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare phone: string | null;
//   declare gstin: string | null;
//   declare receiptFooterText: string | null;
//   declare receiptTermsText: string | null;
//   declare branchCode: string | null;
//   declare lastReceiptNumber: CreationOptional<number>;
//   declare paperWidthMm: CreationOptional<number>;
//   declare vipThreshold: CreationOptional<string>;
//   declare imageUrl: string | null;
//   // NEW (soft-play chime per branch) - see the
//   // 20261016133000-add-location-soft-play-chime migration.
//   declare softPlayChimeUrl: string | null;
//   declare latitude: string | null;
//   declare longitude: string | null;
//   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
//   declare openingDate: string | null;
//   // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
//   // "22:00"). Genuinely separate from marketingStatus above -
//   // marketingStatus is a one-time "has this branch launched yet" flag,
//   // these are the recurring daily timings customers actually need to
//   // know "is it open RIGHT NOW".
//   declare openingTime: string | null;
//   declare closingTime: string | null;
//   // Daily Sale Report (EOD) email settings.
//   declare eodEmailRecipients: CreationOptional<string[] | null>;
//   declare eodEmailEnabled: CreationOptional<boolean>;
//   declare eodEmailSendTime: CreationOptional<string>;
//   declare eodEmailLastSentDate: string | null;
//   // NEW - EOD WhatsApp settings. Independent on/off switch and
//   // recipient list from the email above, but reuses the SAME
//   // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
//   // the one scheduled trigger for this report, not two separate
//   // schedules.
//   declare eodWhatsappNumbers: CreationOptional<string[] | null>;
//   declare eodWhatsappEnabled: CreationOptional<boolean>;
//    // NEW - false hides this branch from the customer app only (POS unaffected).
//   declare showInCustomerApp: CreationOptional<boolean>;
//   // Cash Drawer Daily Report email settings.
//   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
//   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
//   declare cashDrawerEmailSendTime: CreationOptional<string>;
//   declare cashDrawerEmailLastSentDate: string | null;
//   // NEW - Cash Drawer WhatsApp settings, same independent-channel
//   // pattern as eodWhatsapp* above.
//   declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
//   declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Location.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     city: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//     },
//     address: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     receiptFooterText: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     receiptTermsText: {
//       type: DataTypes.STRING(300),
//       allowNull: true,
//     },
//     branchCode: {
//       type: DataTypes.STRING(10),
//       allowNull: true,
//     },
//     lastReceiptNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     paperWidthMm: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 80,
//     },
//     vipThreshold: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 10000.0,
//     },
//     imageUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     softPlayChimeUrl: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     latitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     longitude: {
//       type: DataTypes.DECIMAL(10, 7),
//       allowNull: true,
//     },
//     marketingStatus: {
//       type: DataTypes.ENUM("open", "coming_soon"),
//       allowNull: false,
//       defaultValue: "open",
//     },
//     openingDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     openingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     closingTime: {
//       type: DataTypes.STRING(5),
//       allowNull: true,
//     },
//     eodEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     eodEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "23:00",
//     },
//     eodEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     eodWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     eodWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//      showInCustomerApp: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//       field: "show_in_customer_app",
//     },
//     cashDrawerEmailRecipients: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerEmailEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     cashDrawerEmailSendTime: {
//       type: DataTypes.STRING(5),
//       allowNull: false,
//       defaultValue: "21:00",
//     },
//     cashDrawerEmailLastSentDate: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     cashDrawerWhatsappNumbers: {
//       type: DataTypes.JSON,
//       allowNull: true,
//     },
//     cashDrawerWhatsappEnabled: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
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
//     tableName: "locations",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// export default Location;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class Location extends Model<
  InferAttributes<Location>,
  InferCreationAttributes<Location>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare name: string;
  declare city: string;
  declare address: string | null;
  declare status: CreationOptional<"active" | "inactive">;
  declare phone: string | null;
  declare gstin: string | null;
  declare receiptFooterText: string | null;
  declare receiptTermsText: string | null;
  declare branchCode: string | null;
  declare lastReceiptNumber: CreationOptional<number>;
  declare paperWidthMm: CreationOptional<number>;
  declare vipThreshold: CreationOptional<string>;
  // Branch-wide VIP discount in percent (e.g. 5 = VIP pays 95% of the regular
  // price). NULL / 0 = VIP is switched off for this branch.
  declare vipDiscountPercent: CreationOptional<string | null>;
  declare themeColor: CreationOptional<string | null>;
  declare imageUrl: string | null;
  // NEW (soft-play chime per branch) - see the
  // 20261016133000-add-location-soft-play-chime migration.
  declare softPlayChimeUrl: string | null;
  // NEW (soft-play time per branch) - see the
  // 20261210000000-add-location-soft-play-default migration. NULL = no branch
  // default (the reader's own setting, else 60 minutes, is used as before).
  declare softPlayDefaultMinutes: number | null;
  // NEW - when true this branch's customers are private to it (see
  // services/customerVisibility.ts). Default false = nothing changes.
  declare customersPrivate: CreationOptional<boolean>;
  declare latitude: string | null;
  declare longitude: string | null;
  declare marketingStatus: CreationOptional<"open" | "coming_soon">;
  declare openingDate: string | null;
  // Daily operating hours, "HH:MM" 24-hour format (e.g. "11:00",
  // "22:00"). Genuinely separate from marketingStatus above -
  // marketingStatus is a one-time "has this branch launched yet" flag,
  // these are the recurring daily timings customers actually need to
  // know "is it open RIGHT NOW".
  declare openingTime: string | null;
  declare closingTime: string | null;
  // Daily Sale Report (EOD) email settings.
  declare eodEmailRecipients: CreationOptional<string[] | null>;
  declare eodEmailEnabled: CreationOptional<boolean>;
  declare eodEmailSendTime: CreationOptional<string>;
  declare eodEmailLastSentDate: string | null;
  // NEW - EOD WhatsApp settings. Independent on/off switch and
  // recipient list from the email above, but reuses the SAME
  // eodEmailSendTime/eodEmailLastSentDate - both channels fire off
  // the one scheduled trigger for this report, not two separate
  // schedules.
  declare eodWhatsappNumbers: CreationOptional<string[] | null>;
  declare eodWhatsappEnabled: CreationOptional<boolean>;
  // NEW - false hides this branch from the customer app only (POS unaffected).
  declare showInCustomerApp: CreationOptional<boolean>;
  // Cash Drawer Daily Report email settings.
  declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
  declare cashDrawerEmailEnabled: CreationOptional<boolean>;
  declare cashDrawerEmailSendTime: CreationOptional<string>;
  declare cashDrawerEmailLastSentDate: string | null;
  // NEW - Cash Drawer WhatsApp settings, same independent-channel
  // pattern as eodWhatsapp* above.
  declare cashDrawerWhatsappNumbers: CreationOptional<string[] | null>;
  declare cashDrawerWhatsappEnabled: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Location.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: Tenant,
        key: "id",
      },
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    gstin: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    receiptFooterText: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    receiptTermsText: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    branchCode: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },
    lastReceiptNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    paperWidthMm: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 80,
    },
    vipThreshold: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 10000.0,
    },
    vipDiscountPercent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      defaultValue: null,
    },
    themeColor: {
      type: DataTypes.STRING(7),
      allowNull: true,
      defaultValue: null,
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    softPlayChimeUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    softPlayDefaultMinutes: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
    },
    customersPrivate: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    marketingStatus: {
      type: DataTypes.ENUM("open", "coming_soon"),
      allowNull: false,
      defaultValue: "open",
    },
    openingDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    openingTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
    },
    closingTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
    },
    eodEmailRecipients: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    eodEmailEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    eodEmailSendTime: {
      type: DataTypes.STRING(5),
      allowNull: false,
      defaultValue: "23:00",
    },
    eodEmailLastSentDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    eodWhatsappNumbers: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    eodWhatsappEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    showInCustomerApp: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "show_in_customer_app",
    },
    cashDrawerEmailRecipients: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    cashDrawerEmailEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    cashDrawerEmailSendTime: {
      type: DataTypes.STRING(5),
      allowNull: false,
      defaultValue: "21:00",
    },
    cashDrawerEmailLastSentDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    cashDrawerWhatsappNumbers: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    cashDrawerWhatsappEnabled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    deletedAt: {
      type: DataTypes.DATE,
      defaultValue: null,
    },
  },
  {
    tableName: "locations",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

export default Location;

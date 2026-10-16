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
// // // //   // NEW - the minimum single recharge/package amount that flips a
// // // //   // customer to VIP at this branch. Re-evaluated fresh on every
// // // //   // transaction (see card.service.ts / package.service.ts), not a
// // // //   // lifetime total. Store manager (location_admin, own branch only)
// // // //   // and tenant_super_admin can change this via
// // // //   // PATCH /locations/:id/vip-threshold - see location.service.ts.
// // // //   declare vipThreshold: CreationOptional<string>;
// // // //   // NEW - customer-facing marketing fields, separate on purpose from
// // // //   // the operational `status` (active/inactive) above. A branch can be
// // // //   // operationally active weeks before its public "open" launch, or
// // // //   // listed as "coming_soon" for marketing while still being set up
// // // //   // internally - conflating the two would make one field mean two
// // // //   // different things depending on who's reading it. Powers the
// // // //   // mobile app's Branches screen (customerAuth.service.ts's
// // // //   // getBranches()) and is editable via the existing admin-only
// // // //   // PATCH /locations/:id, tenant_super_admin only - no new endpoint
// // // //   // needed, this just adds fields to what that route already accepts.
// // // //   declare imageUrl: string | null;
// // // //   declare latitude: string | null;
// // // //   declare longitude: string | null;
// // // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // // //   declare openingDate: string | null; // DATEONLY comes back as a string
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
// // //   declare imageUrl: string | null;
// // //   declare latitude: string | null;
// // //   declare longitude: string | null;
// // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // //   declare openingDate: string | null;
// // //   // NEW - per-branch Daily Sale Report email. JSON array (1 to
// // //   // several recipients), its own on/off switch, and its own send
// // //   // time ("HH:MM", 24-hour) - one center can send at 10:00, another
// // //   // at 23:00, and a test branch at whatever time is convenient for
// // //   // verification. lastSentDate stops the minute-by-minute cron from
// // //   // ever double-sending the same day. Internal-tenant-only in
// // //   // practice, enforced in eodEmail.service.ts and
// // //   // eodEmailSettings.controller.ts, not here.
// // //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// // //   declare eodEmailEnabled: CreationOptional<boolean>;
// // //   declare eodEmailSendTime: CreationOptional<string>;
// // //   declare eodEmailLastSentDate: string | null; // DATEONLY comes back as a string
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
// //   declare imageUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // Daily Sale Report (EOD) email - JSON array (1 to several
// //   // recipients), its own on/off switch, and its own send time
// //   // ("HH:MM", 24-hour) - one center can send at 10:00, another at
// //   // 23:00, and a test branch at whatever time is convenient for
// //   // verification. lastSentDate stops the minute-by-minute cron from
// //   // ever double-sending the same day. Internal-tenant-only in
// //   // practice, enforced in eodEmail.service.ts and
// //   // eodEmailSettings.controller.ts, not here.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null; // DATEONLY comes back as a string
// //   // NEW - the Cash Drawer Daily Report email - genuinely independent
// //   // of the EOD email above: its own recipients, its own on/off
// //   // switch, its own send time. A branch can send EOD at 23:00 and the
// //   // Cash Drawer report at 21:00 to a completely different set of
// //   // people (e.g. the accountant, not the owner) - the two never
// //   // interact with each other. Enforced in cashDrawerEmail.service.ts
// //   // and cashDrawerEmailSettings.controller.ts, not here.
// //   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
// //   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
// //   declare cashDrawerEmailSendTime: CreationOptional<string>;
// //   declare cashDrawerEmailLastSentDate: string | null;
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
// //     // NEW - Cash Drawer Daily Report email settings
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
//   declare imageUrl: string | null;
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
// // //   // NEW - the minimum single recharge/package amount that flips a
// // //   // customer to VIP at this branch. Re-evaluated fresh on every
// // //   // transaction (see card.service.ts / package.service.ts), not a
// // //   // lifetime total. Store manager (location_admin, own branch only)
// // //   // and tenant_super_admin can change this via
// // //   // PATCH /locations/:id/vip-threshold - see location.service.ts.
// // //   declare vipThreshold: CreationOptional<string>;
// // //   // NEW - customer-facing marketing fields, separate on purpose from
// // //   // the operational `status` (active/inactive) above. A branch can be
// // //   // operationally active weeks before its public "open" launch, or
// // //   // listed as "coming_soon" for marketing while still being set up
// // //   // internally - conflating the two would make one field mean two
// // //   // different things depending on who's reading it. Powers the
// // //   // mobile app's Branches screen (customerAuth.service.ts's
// // //   // getBranches()) and is editable via the existing admin-only
// // //   // PATCH /locations/:id, tenant_super_admin only - no new endpoint
// // //   // needed, this just adds fields to what that route already accepts.
// // //   declare imageUrl: string | null;
// // //   declare latitude: string | null;
// // //   declare longitude: string | null;
// // //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// // //   declare openingDate: string | null; // DATEONLY comes back as a string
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
// //   declare imageUrl: string | null;
// //   declare latitude: string | null;
// //   declare longitude: string | null;
// //   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
// //   declare openingDate: string | null;
// //   // NEW - per-branch Daily Sale Report email. JSON array (1 to
// //   // several recipients), its own on/off switch, and its own send
// //   // time ("HH:MM", 24-hour) - one center can send at 10:00, another
// //   // at 23:00, and a test branch at whatever time is convenient for
// //   // verification. lastSentDate stops the minute-by-minute cron from
// //   // ever double-sending the same day. Internal-tenant-only in
// //   // practice, enforced in eodEmail.service.ts and
// //   // eodEmailSettings.controller.ts, not here.
// //   declare eodEmailRecipients: CreationOptional<string[] | null>;
// //   declare eodEmailEnabled: CreationOptional<boolean>;
// //   declare eodEmailSendTime: CreationOptional<string>;
// //   declare eodEmailLastSentDate: string | null; // DATEONLY comes back as a string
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
//   declare imageUrl: string | null;
//   declare latitude: string | null;
//   declare longitude: string | null;
//   declare marketingStatus: CreationOptional<"open" | "coming_soon">;
//   declare openingDate: string | null;
//   // Daily Sale Report (EOD) email - JSON array (1 to several
//   // recipients), its own on/off switch, and its own send time
//   // ("HH:MM", 24-hour) - one center can send at 10:00, another at
//   // 23:00, and a test branch at whatever time is convenient for
//   // verification. lastSentDate stops the minute-by-minute cron from
//   // ever double-sending the same day. Internal-tenant-only in
//   // practice, enforced in eodEmail.service.ts and
//   // eodEmailSettings.controller.ts, not here.
//   declare eodEmailRecipients: CreationOptional<string[] | null>;
//   declare eodEmailEnabled: CreationOptional<boolean>;
//   declare eodEmailSendTime: CreationOptional<string>;
//   declare eodEmailLastSentDate: string | null; // DATEONLY comes back as a string
//   // NEW - the Cash Drawer Daily Report email - genuinely independent
//   // of the EOD email above: its own recipients, its own on/off
//   // switch, its own send time. A branch can send EOD at 23:00 and the
//   // Cash Drawer report at 21:00 to a completely different set of
//   // people (e.g. the accountant, not the owner) - the two never
//   // interact with each other. Enforced in cashDrawerEmail.service.ts
//   // and cashDrawerEmailSettings.controller.ts, not here.
//   declare cashDrawerEmailRecipients: CreationOptional<string[] | null>;
//   declare cashDrawerEmailEnabled: CreationOptional<boolean>;
//   declare cashDrawerEmailSendTime: CreationOptional<string>;
//   declare cashDrawerEmailLastSentDate: string | null;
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
//     // NEW - Cash Drawer Daily Report email settings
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
  declare imageUrl: string | null;
  // NEW (soft-play chime per branch) - see the
  // 20261016133000-add-location-soft-play-chime migration.
  declare softPlayChimeUrl: string | null;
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
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    softPlayChimeUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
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

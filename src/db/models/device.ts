// // // // // import {
// // // // //   CreationOptional,
// // // // //   DataTypes,
// // // // //   InferAttributes,
// // // // //   InferCreationAttributes,
// // // // //   Model,
// // // // // } from "sequelize";
// // // // // import sequelize from "./sequelize";
// // // // // import Tenant from "./tenant";
// // // // // import Location from "./location";

// // // // // class Device extends Model<
// // // // //   InferAttributes<Device>,
// // // // //   InferCreationAttributes<Device>
// // // // // > {
// // // // //   declare id: CreationOptional<string>;
// // // // //   declare tenantId: string;
// // // // //   declare locationId: string;
// // // // //   declare name: string;
// // // // //   declare macAddress: string;
// // // // //   declare price: CreationOptional<string>;
// // // // //   declare vipPrice: string | null;
// // // // //   declare status: CreationOptional<"active" | "inactive">;

// // // // //   // Reader protocol fields (vendor V19 doc)
// // // // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // // // //   declare machineNo: CreationOptional<string | null>;
// // // // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // // // //   declare softVersion: CreationOptional<string | null>;
// // // // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // // // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // // // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // // // //   // game machine, on this SAME row, using the SAME confirm_play
// // // // //   // event. 'config' already carries device-specific overrides (see
// // // // //   // getDeviceInfo above), so the soft-play duration lives there too
// // // // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // // // //   // column - one JSON blob for "extra settings a device might have,"
// // // // //   // consistent with how config is already used.
// // // // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // // // //   declare createdAt: CreationOptional<Date>;
// // // // //   declare updatedAt: CreationOptional<Date>;
// // // // // }

// // // // // Device.init(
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
// // // // //     locationId: {
// // // // //       type: DataTypes.UUID,
// // // // //       allowNull: false,
// // // // //       references: { model: Location, key: "id" },
// // // // //     },
// // // // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // // // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // // // //     price: {
// // // // //       type: DataTypes.DECIMAL(10, 2),
// // // // //       allowNull: false,
// // // // //       defaultValue: 0,
// // // // //     },
// // // // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // // // //     status: {
// // // // //       type: DataTypes.ENUM("active", "inactive"),
// // // // //       allowNull: false,
// // // // //       defaultValue: "active",
// // // // //     },
// // // // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // // // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // // // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // // // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // // // //     config: { type: DataTypes.JSON, allowNull: true },
// // // // //     balanceCheckDevice: {
// // // // //       type: DataTypes.TINYINT,
// // // // //       allowNull: false,
// // // // //       defaultValue: 0,
// // // // //     },
// // // // //     deviceType: {
// // // // //       type: DataTypes.ENUM("game", "soft_play"),
// // // // //       allowNull: false,
// // // // //       defaultValue: "game",
// // // // //     },
// // // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // // //   },
// // // // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // // // );

// // // // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // // // export default Device;

// // // // import {
// // // //   CreationOptional,
// // // //   DataTypes,
// // // //   InferAttributes,
// // // //   InferCreationAttributes,
// // // //   Model,
// // // // } from "sequelize";
// // // // import sequelize from "./sequelize";
// // // // import Tenant from "./tenant";
// // // // import Location from "./location";

// // // // class Device extends Model<
// // // //   InferAttributes<Device>,
// // // //   InferCreationAttributes<Device>
// // // // > {
// // // //   declare id: CreationOptional<string>;
// // // //   declare tenantId: string;
// // // //   declare locationId: string;
// // // //   declare name: string;
// // // //   declare macAddress: string;
// // // //   declare price: CreationOptional<string>;
// // // //   declare vipPrice: string | null;
// // // //   declare status: CreationOptional<"active" | "inactive">;

// // // //   declare deviceId: CreationOptional<string | null>;
// // // //   declare machineNo: CreationOptional<string | null>;
// // // //   declare secretKey: CreationOptional<string | null>;
// // // //   declare softVersion: CreationOptional<string | null>;
// // // //   declare config: CreationOptional<Record<string, unknown> | null>;
// // // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// // // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // // //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// // // //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// // // //   // in one JSON blob mirroring the vendor doc's own response shape -
// // // //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// // // //   // verbatim.
// // // //   declare theme: CreationOptional<Record<string, unknown> | null>;
// // // //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// // // //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// // // //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// // // //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// // // //   declare numberOfPulses: CreationOptional<number>;

// // // //   declare createdAt: CreationOptional<Date>;
// // // //   declare updatedAt: CreationOptional<Date>;
// // // // }

// // // // Device.init(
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
// // // //     locationId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Location, key: "id" },
// // // //     },
// // // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // // //     price: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // // //     status: {
// // // //       type: DataTypes.ENUM("active", "inactive"),
// // // //       allowNull: false,
// // // //       defaultValue: "active",
// // // //     },
// // // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // // //     config: { type: DataTypes.JSON, allowNull: true },
// // // //     balanceCheckDevice: {
// // // //       type: DataTypes.TINYINT,
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     deviceType: {
// // // //       type: DataTypes.ENUM("game", "soft_play"),
// // // //       allowNull: false,
// // // //       defaultValue: "game",
// // // //     },
// // // //     theme: { type: DataTypes.JSON, allowNull: true },
// // // //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// // // //     dbpInterval: {
// // // //       type: DataTypes.INTEGER,
// // // //       allowNull: false,
// // // //       defaultValue: 60,
// // // //     },
// // // //     numberOfPulses: {
// // // //       type: DataTypes.INTEGER,
// // // //       allowNull: false,
// // // //       defaultValue: 1,
// // // //     },
// // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //   },
// // // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // // );

// // // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // // export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   declare deviceId: CreationOptional<string | null>;
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>;
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>;
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   declare theme: CreationOptional<Record<string, unknown> | null>;
// // //   declare ticketType: CreationOptional<0 | 1>;
// // //   declare dbpInterval: CreationOptional<number>;
// // //   declare numberOfPulses: CreationOptional<number>;

// // //   // NEW - the physical reader's OWN reported firmware version
// // //   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
// // //   // every time it calls in. This is genuinely different from
// // //   // device_firmware_versions.version (which is what WE uploaded as
// // //   // the target) - this column is what the hardware itself is
// // //   // actually running right now, so the two can be compared and shown
// // //   // side-by-side ("device: 1006, target: 1007 - update pending").
// // //   declare reportedFirmwareVersion: string | null;
// // //   declare reportedFirmwareAt: Date | null;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     theme: { type: DataTypes.JSON, allowNull: true },
// // //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// // //     dbpInterval: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 60,
// // //     },
// // //     numberOfPulses: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 1,
// // //     },
// // //     reportedFirmwareVersion: {
// // //       type: DataTypes.STRING(50),
// // //       allowNull: true,
// // //     },
// // //     reportedFirmwareAt: {
// // //       type: DataTypes.DATE,
// // //       allowNull: true,
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

// // // // import {
// // // //   CreationOptional,
// // // //   DataTypes,
// // // //   InferAttributes,
// // // //   InferCreationAttributes,
// // // //   Model,
// // // // } from "sequelize";
// // // // import sequelize from "./sequelize";
// // // // import Tenant from "./tenant";
// // // // import Location from "./location";

// // // // class Device extends Model<
// // // //   InferAttributes<Device>,
// // // //   InferCreationAttributes<Device>
// // // // > {
// // // //   declare id: CreationOptional<string>;
// // // //   declare tenantId: string;
// // // //   declare locationId: string;
// // // //   declare name: string;
// // // //   declare macAddress: string;
// // // //   declare price: CreationOptional<string>;
// // // //   declare vipPrice: string | null;
// // // //   declare status: CreationOptional<"active" | "inactive">;

// // // //   // Reader protocol fields (vendor V19 doc)
// // // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // // //   declare machineNo: CreationOptional<string | null>;
// // // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // // //   declare softVersion: CreationOptional<string | null>;
// // // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // // //   // game machine, on this SAME row, using the SAME confirm_play
// // // //   // event. 'config' already carries device-specific overrides (see
// // // //   // getDeviceInfo above), so the soft-play duration lives there too
// // // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // // //   // column - one JSON blob for "extra settings a device might have,"
// // // //   // consistent with how config is already used.
// // // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // // //   declare createdAt: CreationOptional<Date>;
// // // //   declare updatedAt: CreationOptional<Date>;
// // // // }

// // // // Device.init(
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
// // // //     locationId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Location, key: "id" },
// // // //     },
// // // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // // //     price: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // // //     status: {
// // // //       type: DataTypes.ENUM("active", "inactive"),
// // // //       allowNull: false,
// // // //       defaultValue: "active",
// // // //     },
// // // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // // //     config: { type: DataTypes.JSON, allowNull: true },
// // // //     balanceCheckDevice: {
// // // //       type: DataTypes.TINYINT,
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     deviceType: {
// // // //       type: DataTypes.ENUM("game", "soft_play"),
// // // //       allowNull: false,
// // // //       defaultValue: "game",
// // // //     },
// // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //   },
// // // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // // );

// // // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // // export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   declare deviceId: CreationOptional<string | null>;
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>;
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>;
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// // //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// // //   // in one JSON blob mirroring the vendor doc's own response shape -
// // //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// // //   // verbatim.
// // //   declare theme: CreationOptional<Record<string, unknown> | null>;
// // //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// // //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// // //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// // //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// // //   declare numberOfPulses: CreationOptional<number>;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     theme: { type: DataTypes.JSON, allowNull: true },
// // //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// // //     dbpInterval: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 60,
// // //     },
// // //     numberOfPulses: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 1,
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   declare deviceId: CreationOptional<string | null>;
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>;
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>;
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   declare theme: CreationOptional<Record<string, unknown> | null>;
// //   // NEW (Ver23 vendor doc, 2026-09-29) - widened from "0 | 1" to admit
// //   // 2 ("Gift"), this device's own configured default ticket type
// //   // (0=E-ticket, 1=Physical ticket, 2=Gift). The column itself is a
// //   // plain TINYINT with no DB-level enum, so this is a TypeScript-only
// //   // change - no migration needed.
// //   declare ticketType: CreationOptional<0 | 1 | 2>;
// //   declare dbpInterval: CreationOptional<number>;
// //   declare numberOfPulses: CreationOptional<number>;

// //   // NEW - the physical reader's OWN reported firmware version
// //   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
// //   // every time it calls in. This is genuinely different from
// //   // device_firmware_versions.version (which is what WE uploaded as
// //   // the target) - this column is what the hardware itself is
// //   // actually running right now, so the two can be compared and shown
// //   // side-by-side ("device: 1006, target: 1007 - update pending").
// //   declare reportedFirmwareVersion: string | null;
// //   declare reportedFirmwareAt: Date | null;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     theme: { type: DataTypes.JSON, allowNull: true },
// //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// //     dbpInterval: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 60,
// //     },
// //     numberOfPulses: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     reportedFirmwareVersion: {
// //       type: DataTypes.STRING(50),
// //       allowNull: true,
// //     },
// //     reportedFirmwareAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

// // // // import {
// // // //   CreationOptional,
// // // //   DataTypes,
// // // //   InferAttributes,
// // // //   InferCreationAttributes,
// // // //   Model,
// // // // } from "sequelize";
// // // // import sequelize from "./sequelize";
// // // // import Tenant from "./tenant";
// // // // import Location from "./location";

// // // // class Device extends Model<
// // // //   InferAttributes<Device>,
// // // //   InferCreationAttributes<Device>
// // // // > {
// // // //   declare id: CreationOptional<string>;
// // // //   declare tenantId: string;
// // // //   declare locationId: string;
// // // //   declare name: string;
// // // //   declare macAddress: string;
// // // //   declare price: CreationOptional<string>;
// // // //   declare vipPrice: string | null;
// // // //   declare status: CreationOptional<"active" | "inactive">;

// // // //   // Reader protocol fields (vendor V19 doc)
// // // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // // //   declare machineNo: CreationOptional<string | null>;
// // // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // // //   declare softVersion: CreationOptional<string | null>;
// // // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // // //   // game machine, on this SAME row, using the SAME confirm_play
// // // //   // event. 'config' already carries device-specific overrides (see
// // // //   // getDeviceInfo above), so the soft-play duration lives there too
// // // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // // //   // column - one JSON blob for "extra settings a device might have,"
// // // //   // consistent with how config is already used.
// // // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // // //   declare createdAt: CreationOptional<Date>;
// // // //   declare updatedAt: CreationOptional<Date>;
// // // // }

// // // // Device.init(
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
// // // //     locationId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Location, key: "id" },
// // // //     },
// // // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // // //     price: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // // //     status: {
// // // //       type: DataTypes.ENUM("active", "inactive"),
// // // //       allowNull: false,
// // // //       defaultValue: "active",
// // // //     },
// // // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // // //     config: { type: DataTypes.JSON, allowNull: true },
// // // //     balanceCheckDevice: {
// // // //       type: DataTypes.TINYINT,
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     deviceType: {
// // // //       type: DataTypes.ENUM("game", "soft_play"),
// // // //       allowNull: false,
// // // //       defaultValue: "game",
// // // //     },
// // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //   },
// // // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // // );

// // // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // // export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   declare deviceId: CreationOptional<string | null>;
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>;
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>;
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// // //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// // //   // in one JSON blob mirroring the vendor doc's own response shape -
// // //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// // //   // verbatim.
// // //   declare theme: CreationOptional<Record<string, unknown> | null>;
// // //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// // //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// // //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// // //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// // //   declare numberOfPulses: CreationOptional<number>;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     theme: { type: DataTypes.JSON, allowNull: true },
// // //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// // //     dbpInterval: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 60,
// // //     },
// // //     numberOfPulses: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 1,
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   declare deviceId: CreationOptional<string | null>;
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>;
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>;
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   declare theme: CreationOptional<Record<string, unknown> | null>;
// //   declare ticketType: CreationOptional<0 | 1>;
// //   declare dbpInterval: CreationOptional<number>;
// //   declare numberOfPulses: CreationOptional<number>;

// //   // NEW - the physical reader's OWN reported firmware version
// //   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
// //   // every time it calls in. This is genuinely different from
// //   // device_firmware_versions.version (which is what WE uploaded as
// //   // the target) - this column is what the hardware itself is
// //   // actually running right now, so the two can be compared and shown
// //   // side-by-side ("device: 1006, target: 1007 - update pending").
// //   declare reportedFirmwareVersion: string | null;
// //   declare reportedFirmwareAt: Date | null;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     theme: { type: DataTypes.JSON, allowNull: true },
// //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// //     dbpInterval: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 60,
// //     },
// //     numberOfPulses: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     reportedFirmwareVersion: {
// //       type: DataTypes.STRING(50),
// //       allowNull: true,
// //     },
// //     reportedFirmwareAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   // Reader protocol fields (vendor V19 doc)
// // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // //   // game machine, on this SAME row, using the SAME confirm_play
// // //   // event. 'config' already carries device-specific overrides (see
// // //   // getDeviceInfo above), so the soft-play duration lives there too
// // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // //   // column - one JSON blob for "extra settings a device might have,"
// // //   // consistent with how config is already used.
// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   declare deviceId: CreationOptional<string | null>;
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>;
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>;
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// //   // in one JSON blob mirroring the vendor doc's own response shape -
// //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// //   // verbatim.
// //   declare theme: CreationOptional<Record<string, unknown> | null>;
// //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// //   declare numberOfPulses: CreationOptional<number>;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     theme: { type: DataTypes.JSON, allowNull: true },
// //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// //     dbpInterval: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 60,
// //     },
// //     numberOfPulses: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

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

// class Device extends Model<
//   InferAttributes<Device>,
//   InferCreationAttributes<Device>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare macAddress: string;
//   declare price: CreationOptional<string>;
//   declare vipPrice: string | null;
//   declare status: CreationOptional<"active" | "inactive">;

//   declare deviceId: CreationOptional<string | null>;
//   declare machineNo: CreationOptional<string | null>;
//   declare secretKey: CreationOptional<string | null>;
//   declare softVersion: CreationOptional<string | null>;
//   declare config: CreationOptional<Record<string, unknown> | null>;
//   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

//   declare deviceType: CreationOptional<"game" | "soft_play">;

//   declare theme: CreationOptional<Record<string, unknown> | null>;
//   // NEW (Ver23 vendor doc, 2026-09-29) - widened from "0 | 1" to admit
//   // 2 ("Gift"), this device's own configured default ticket type
//   // (0=E-ticket, 1=Physical ticket, 2=Gift). The column itself is a
//   // plain TINYINT with no DB-level enum, so this is a TypeScript-only
//   // change - no migration needed.
//   declare ticketType: CreationOptional<0 | 1 | 2>;
//   declare dbpInterval: CreationOptional<number>;
//   declare numberOfPulses: CreationOptional<number>;

//   // NEW - the physical reader's OWN reported firmware version
//   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
//   // every time it calls in. This is genuinely different from
//   // device_firmware_versions.version (which is what WE uploaded as
//   // the target) - this column is what the hardware itself is
//   // actually running right now, so the two can be compared and shown
//   // side-by-side ("device: 1006, target: 1007 - update pending").
//   declare reportedFirmwareVersion: string | null;
//   declare reportedFirmwareAt: Date | null;

//   // NEW (Ver24 vendor doc) - GET_BPARAM can now carry "reboot": 1, which
//   // makes the card reader restart itself. rebootRequestedAt is set by an
//   // admin pressing "Reboot reader"; rebootSentAt is stamped the first time
//   // we actually hand reboot:1 to the reader; the reader's next DEV_INFO
//   // (it sends one on every start-up) proves it restarted and clears both.
//   declare rebootRequestedAt: Date | null;
//   declare rebootSentAt: Date | null;

//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Device.init(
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
//     macAddress: { type: DataTypes.STRING(20), allowNull: false },
//     price: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
//     machineNo: { type: DataTypes.STRING(20), allowNull: true },
//     secretKey: { type: DataTypes.STRING(255), allowNull: true },
//     softVersion: { type: DataTypes.STRING(20), allowNull: true },
//     config: { type: DataTypes.JSON, allowNull: true },
//     balanceCheckDevice: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     deviceType: {
//       type: DataTypes.ENUM("game", "soft_play"),
//       allowNull: false,
//       defaultValue: "game",
//     },
//     theme: { type: DataTypes.JSON, allowNull: true },
//     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
//     dbpInterval: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 60,
//     },
//     numberOfPulses: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     reportedFirmwareVersion: {
//       type: DataTypes.STRING(50),
//       allowNull: true,
//     },
//     reportedFirmwareAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     rebootRequestedAt: { type: DataTypes.DATE, allowNull: true },
//     rebootSentAt: { type: DataTypes.DATE, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // A reboot request older than this is ignored (and shown as expired in the
// // admin UI) so a reader that never restarts can't be told to reboot forever.
// export const REBOOT_REQUEST_TTL_MS = 15 * 60 * 1000;

// export default Device;

// // // // import {
// // // //   CreationOptional,
// // // //   DataTypes,
// // // //   InferAttributes,
// // // //   InferCreationAttributes,
// // // //   Model,
// // // // } from "sequelize";
// // // // import sequelize from "./sequelize";
// // // // import Tenant from "./tenant";
// // // // import Location from "./location";

// // // // class Device extends Model<
// // // //   InferAttributes<Device>,
// // // //   InferCreationAttributes<Device>
// // // // > {
// // // //   declare id: CreationOptional<string>;
// // // //   declare tenantId: string;
// // // //   declare locationId: string;
// // // //   declare name: string;
// // // //   declare macAddress: string;
// // // //   declare price: CreationOptional<string>;
// // // //   declare vipPrice: string | null;
// // // //   declare status: CreationOptional<"active" | "inactive">;

// // // //   // Reader protocol fields (vendor V19 doc)
// // // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // // //   declare machineNo: CreationOptional<string | null>;
// // // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // // //   declare softVersion: CreationOptional<string | null>;
// // // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // // //   // game machine, on this SAME row, using the SAME confirm_play
// // // //   // event. 'config' already carries device-specific overrides (see
// // // //   // getDeviceInfo above), so the soft-play duration lives there too
// // // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // // //   // column - one JSON blob for "extra settings a device might have,"
// // // //   // consistent with how config is already used.
// // // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // // //   declare createdAt: CreationOptional<Date>;
// // // //   declare updatedAt: CreationOptional<Date>;
// // // // }

// // // // Device.init(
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
// // // //     locationId: {
// // // //       type: DataTypes.UUID,
// // // //       allowNull: false,
// // // //       references: { model: Location, key: "id" },
// // // //     },
// // // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // // //     price: {
// // // //       type: DataTypes.DECIMAL(10, 2),
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // // //     status: {
// // // //       type: DataTypes.ENUM("active", "inactive"),
// // // //       allowNull: false,
// // // //       defaultValue: "active",
// // // //     },
// // // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // // //     config: { type: DataTypes.JSON, allowNull: true },
// // // //     balanceCheckDevice: {
// // // //       type: DataTypes.TINYINT,
// // // //       allowNull: false,
// // // //       defaultValue: 0,
// // // //     },
// // // //     deviceType: {
// // // //       type: DataTypes.ENUM("game", "soft_play"),
// // // //       allowNull: false,
// // // //       defaultValue: "game",
// // // //     },
// // // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // // //   },
// // // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // // );

// // // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // // export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   declare deviceId: CreationOptional<string | null>;
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>;
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>;
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// // //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// // //   // in one JSON blob mirroring the vendor doc's own response shape -
// // //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// // //   // verbatim.
// // //   declare theme: CreationOptional<Record<string, unknown> | null>;
// // //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// // //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// // //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// // //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// // //   declare numberOfPulses: CreationOptional<number>;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     theme: { type: DataTypes.JSON, allowNull: true },
// // //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// // //     dbpInterval: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 60,
// // //     },
// // //     numberOfPulses: {
// // //       type: DataTypes.INTEGER,
// // //       allowNull: false,
// // //       defaultValue: 1,
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   declare deviceId: CreationOptional<string | null>;
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>;
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>;
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   declare theme: CreationOptional<Record<string, unknown> | null>;
// //   declare ticketType: CreationOptional<0 | 1>;
// //   declare dbpInterval: CreationOptional<number>;
// //   declare numberOfPulses: CreationOptional<number>;

// //   // NEW - the physical reader's OWN reported firmware version
// //   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
// //   // every time it calls in. This is genuinely different from
// //   // device_firmware_versions.version (which is what WE uploaded as
// //   // the target) - this column is what the hardware itself is
// //   // actually running right now, so the two can be compared and shown
// //   // side-by-side ("device: 1006, target: 1007 - update pending").
// //   declare reportedFirmwareVersion: string | null;
// //   declare reportedFirmwareAt: Date | null;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     theme: { type: DataTypes.JSON, allowNull: true },
// //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// //     dbpInterval: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 60,
// //     },
// //     numberOfPulses: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     reportedFirmwareVersion: {
// //       type: DataTypes.STRING(50),
// //       allowNull: true,
// //     },
// //     reportedFirmwareAt: {
// //       type: DataTypes.DATE,
// //       allowNull: true,
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   // Reader protocol fields (vendor V19 doc)
// // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // //   // game machine, on this SAME row, using the SAME confirm_play
// // //   // event. 'config' already carries device-specific overrides (see
// // //   // getDeviceInfo above), so the soft-play duration lives there too
// // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // //   // column - one JSON blob for "extra settings a device might have,"
// // //   // consistent with how config is already used.
// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   declare deviceId: CreationOptional<string | null>;
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>;
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>;
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// //   // in one JSON blob mirroring the vendor doc's own response shape -
// //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// //   // verbatim.
// //   declare theme: CreationOptional<Record<string, unknown> | null>;
// //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// //   declare numberOfPulses: CreationOptional<number>;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     theme: { type: DataTypes.JSON, allowNull: true },
// //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// //     dbpInterval: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 60,
// //     },
// //     numberOfPulses: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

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

// class Device extends Model<
//   InferAttributes<Device>,
//   InferCreationAttributes<Device>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare macAddress: string;
//   declare price: CreationOptional<string>;
//   declare vipPrice: string | null;
//   declare status: CreationOptional<"active" | "inactive">;

//   declare deviceId: CreationOptional<string | null>;
//   declare machineNo: CreationOptional<string | null>;
//   declare secretKey: CreationOptional<string | null>;
//   declare softVersion: CreationOptional<string | null>;
//   declare config: CreationOptional<Record<string, unknown> | null>;
//   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

//   declare deviceType: CreationOptional<"game" | "soft_play">;

//   declare theme: CreationOptional<Record<string, unknown> | null>;
//   // NEW (Ver23 vendor doc, 2026-09-29) - widened from "0 | 1" to admit
//   // 2 ("Gift"), this device's own configured default ticket type
//   // (0=E-ticket, 1=Physical ticket, 2=Gift). The column itself is a
//   // plain TINYINT with no DB-level enum, so this is a TypeScript-only
//   // change - no migration needed.
//   declare ticketType: CreationOptional<0 | 1 | 2>;
//   declare dbpInterval: CreationOptional<number>;
//   declare numberOfPulses: CreationOptional<number>;

//   // NEW - the physical reader's OWN reported firmware version
//   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
//   // every time it calls in. This is genuinely different from
//   // device_firmware_versions.version (which is what WE uploaded as
//   // the target) - this column is what the hardware itself is
//   // actually running right now, so the two can be compared and shown
//   // side-by-side ("device: 1006, target: 1007 - update pending").
//   declare reportedFirmwareVersion: string | null;
//   declare reportedFirmwareAt: Date | null;

//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Device.init(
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
//     macAddress: { type: DataTypes.STRING(20), allowNull: false },
//     price: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
//     machineNo: { type: DataTypes.STRING(20), allowNull: true },
//     secretKey: { type: DataTypes.STRING(255), allowNull: true },
//     softVersion: { type: DataTypes.STRING(20), allowNull: true },
//     config: { type: DataTypes.JSON, allowNull: true },
//     balanceCheckDevice: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     deviceType: {
//       type: DataTypes.ENUM("game", "soft_play"),
//       allowNull: false,
//       defaultValue: "game",
//     },
//     theme: { type: DataTypes.JSON, allowNull: true },
//     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
//     dbpInterval: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 60,
//     },
//     numberOfPulses: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     reportedFirmwareVersion: {
//       type: DataTypes.STRING(50),
//       allowNull: true,
//     },
//     reportedFirmwareAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// export default Device;

// // // import {
// // //   CreationOptional,
// // //   DataTypes,
// // //   InferAttributes,
// // //   InferCreationAttributes,
// // //   Model,
// // // } from "sequelize";
// // // import sequelize from "./sequelize";
// // // import Tenant from "./tenant";
// // // import Location from "./location";

// // // class Device extends Model<
// // //   InferAttributes<Device>,
// // //   InferCreationAttributes<Device>
// // // > {
// // //   declare id: CreationOptional<string>;
// // //   declare tenantId: string;
// // //   declare locationId: string;
// // //   declare name: string;
// // //   declare macAddress: string;
// // //   declare price: CreationOptional<string>;
// // //   declare vipPrice: string | null;
// // //   declare status: CreationOptional<"active" | "inactive">;

// // //   // Reader protocol fields (vendor V19 doc)
// // //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// // //   declare machineNo: CreationOptional<string | null>;
// // //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// // //   declare softVersion: CreationOptional<string | null>;
// // //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// // //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// // //   // NEW - distinguishes a soft-play entrance reader from a regular
// // //   // game machine, on this SAME row, using the SAME confirm_play
// // //   // event. 'config' already carries device-specific overrides (see
// // //   // getDeviceInfo above), so the soft-play duration lives there too
// // //   // as config.softPlayDurationMinutes rather than a new dedicated
// // //   // column - one JSON blob for "extra settings a device might have,"
// // //   // consistent with how config is already used.
// // //   declare deviceType: CreationOptional<"game" | "soft_play">;

// // //   declare createdAt: CreationOptional<Date>;
// // //   declare updatedAt: CreationOptional<Date>;
// // // }

// // // Device.init(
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
// // //     locationId: {
// // //       type: DataTypes.UUID,
// // //       allowNull: false,
// // //       references: { model: Location, key: "id" },
// // //     },
// // //     name: { type: DataTypes.STRING(150), allowNull: false },
// // //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// // //     price: {
// // //       type: DataTypes.DECIMAL(10, 2),
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// // //     status: {
// // //       type: DataTypes.ENUM("active", "inactive"),
// // //       allowNull: false,
// // //       defaultValue: "active",
// // //     },
// // //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// // //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// // //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// // //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// // //     config: { type: DataTypes.JSON, allowNull: true },
// // //     balanceCheckDevice: {
// // //       type: DataTypes.TINYINT,
// // //       allowNull: false,
// // //       defaultValue: 0,
// // //     },
// // //     deviceType: {
// // //       type: DataTypes.ENUM("game", "soft_play"),
// // //       allowNull: false,
// // //       defaultValue: "game",
// // //     },
// // //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// // //   },
// // //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // // );

// // // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // // export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   declare deviceId: CreationOptional<string | null>;
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>;
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>;
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
// //   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
// //   // in one JSON blob mirroring the vendor doc's own response shape -
// //   // readerGateway.service.ts's getDeviceTheme() reads this almost
// //   // verbatim.
// //   declare theme: CreationOptional<Record<string, unknown> | null>;
// //   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
// //   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
// //   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
// //   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
// //   declare numberOfPulses: CreationOptional<number>;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     theme: { type: DataTypes.JSON, allowNull: true },
// //     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
// //     dbpInterval: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 60,
// //     },
// //     numberOfPulses: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 1,
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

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

// class Device extends Model<
//   InferAttributes<Device>,
//   InferCreationAttributes<Device>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare macAddress: string;
//   declare price: CreationOptional<string>;
//   declare vipPrice: string | null;
//   declare status: CreationOptional<"active" | "inactive">;

//   declare deviceId: CreationOptional<string | null>;
//   declare machineNo: CreationOptional<string | null>;
//   declare secretKey: CreationOptional<string | null>;
//   declare softVersion: CreationOptional<string | null>;
//   declare config: CreationOptional<Record<string, unknown> | null>;
//   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

//   declare deviceType: CreationOptional<"game" | "soft_play">;

//   declare theme: CreationOptional<Record<string, unknown> | null>;
//   declare ticketType: CreationOptional<0 | 1>;
//   declare dbpInterval: CreationOptional<number>;
//   declare numberOfPulses: CreationOptional<number>;

//   // NEW - the physical reader's OWN reported firmware version
//   // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
//   // every time it calls in. This is genuinely different from
//   // device_firmware_versions.version (which is what WE uploaded as
//   // the target) - this column is what the hardware itself is
//   // actually running right now, so the two can be compared and shown
//   // side-by-side ("device: 1006, target: 1007 - update pending").
//   declare reportedFirmwareVersion: string | null;
//   declare reportedFirmwareAt: Date | null;

//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Device.init(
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
//     macAddress: { type: DataTypes.STRING(20), allowNull: false },
//     price: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
//     machineNo: { type: DataTypes.STRING(20), allowNull: true },
//     secretKey: { type: DataTypes.STRING(255), allowNull: true },
//     softVersion: { type: DataTypes.STRING(20), allowNull: true },
//     config: { type: DataTypes.JSON, allowNull: true },
//     balanceCheckDevice: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     deviceType: {
//       type: DataTypes.ENUM("game", "soft_play"),
//       allowNull: false,
//       defaultValue: "game",
//     },
//     theme: { type: DataTypes.JSON, allowNull: true },
//     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
//     dbpInterval: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 60,
//     },
//     numberOfPulses: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     reportedFirmwareVersion: {
//       type: DataTypes.STRING(50),
//       allowNull: true,
//     },
//     reportedFirmwareAt: {
//       type: DataTypes.DATE,
//       allowNull: true,
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// export default Device;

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

// // class Device extends Model<
// //   InferAttributes<Device>,
// //   InferCreationAttributes<Device>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare macAddress: string;
// //   declare price: CreationOptional<string>;
// //   declare vipPrice: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;

// //   // Reader protocol fields (vendor V19 doc)
// //   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
// //   declare machineNo: CreationOptional<string | null>;
// //   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
// //   declare softVersion: CreationOptional<string | null>;
// //   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
// //   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

// //   // NEW - distinguishes a soft-play entrance reader from a regular
// //   // game machine, on this SAME row, using the SAME confirm_play
// //   // event. 'config' already carries device-specific overrides (see
// //   // getDeviceInfo above), so the soft-play duration lives there too
// //   // as config.softPlayDurationMinutes rather than a new dedicated
// //   // column - one JSON blob for "extra settings a device might have,"
// //   // consistent with how config is already used.
// //   declare deviceType: CreationOptional<"game" | "soft_play">;

// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // Device.init(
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
// //     macAddress: { type: DataTypes.STRING(20), allowNull: false },
// //     price: {
// //       type: DataTypes.DECIMAL(10, 2),
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
// //     machineNo: { type: DataTypes.STRING(20), allowNull: true },
// //     secretKey: { type: DataTypes.STRING(255), allowNull: true },
// //     softVersion: { type: DataTypes.STRING(20), allowNull: true },
// //     config: { type: DataTypes.JSON, allowNull: true },
// //     balanceCheckDevice: {
// //       type: DataTypes.TINYINT,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     deviceType: {
// //       type: DataTypes.ENUM("game", "soft_play"),
// //       allowNull: false,
// //       defaultValue: "game",
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// // );

// // Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// // export default Device;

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

// class Device extends Model<
//   InferAttributes<Device>,
//   InferCreationAttributes<Device>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare macAddress: string;
//   declare price: CreationOptional<string>;
//   declare vipPrice: string | null;
//   declare status: CreationOptional<"active" | "inactive">;

//   declare deviceId: CreationOptional<string | null>;
//   declare machineNo: CreationOptional<string | null>;
//   declare secretKey: CreationOptional<string | null>;
//   declare softVersion: CreationOptional<string | null>;
//   declare config: CreationOptional<Record<string, unknown> | null>;
//   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

//   declare deviceType: CreationOptional<"game" | "soft_play">;

//   // NEW - §3.7 getDeviceTheme. shopLogo/back.backImg/back.frontColor/
//   // idleAdState/idleAdInterval/imageList/soundCoin/soundTicket, all
//   // in one JSON blob mirroring the vendor doc's own response shape -
//   // readerGateway.service.ts's getDeviceTheme() reads this almost
//   // verbatim.
//   declare theme: CreationOptional<Record<string, unknown> | null>;
//   // NEW - DEV_INFO response fields the vendor doc added in V15/V22
//   // that DEFAULT_DEVICE_CONFIG doesn't cover per-device.
//   declare ticketType: CreationOptional<0 | 1>; // 0: E-ticket, 1: Physical ticket
//   declare dbpInterval: CreationOptional<number>; // seconds, GET_BPARAM poll interval
//   declare numberOfPulses: CreationOptional<number>;

//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Device.init(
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
//     macAddress: { type: DataTypes.STRING(20), allowNull: false },
//     price: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
//     machineNo: { type: DataTypes.STRING(20), allowNull: true },
//     secretKey: { type: DataTypes.STRING(255), allowNull: true },
//     softVersion: { type: DataTypes.STRING(20), allowNull: true },
//     config: { type: DataTypes.JSON, allowNull: true },
//     balanceCheckDevice: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     deviceType: {
//       type: DataTypes.ENUM("game", "soft_play"),
//       allowNull: false,
//       defaultValue: "game",
//     },
//     theme: { type: DataTypes.JSON, allowNull: true },
//     ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
//     dbpInterval: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 60,
//     },
//     numberOfPulses: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "devices", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// export default Device;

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

class Device extends Model<
  InferAttributes<Device>,
  InferCreationAttributes<Device>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare macAddress: string;
  declare price: CreationOptional<string>;
  declare vipPrice: string | null;
  // true = vipPrice is derived from price + the branch VIP discount percent and
  // is recalculated whenever the regular price changes.
  declare vipAuto: CreationOptional<boolean>;
  declare status: CreationOptional<"active" | "inactive">;

  declare deviceId: CreationOptional<string | null>;
  declare machineNo: CreationOptional<string | null>;
  declare secretKey: CreationOptional<string | null>;
  declare softVersion: CreationOptional<string | null>;
  declare config: CreationOptional<Record<string, unknown> | null>;
  declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>;

  declare deviceType: CreationOptional<"game" | "soft_play">;

  declare theme: CreationOptional<Record<string, unknown> | null>;
  // NEW (Ver23 vendor doc, 2026-09-29) - widened from "0 | 1" to admit
  // 2 ("Gift"), this device's own configured default ticket type
  // (0=E-ticket, 1=Physical ticket, 2=Gift). The column itself is a
  // plain TINYINT with no DB-level enum, so this is a TypeScript-only
  // change - no migration needed.
  declare ticketType: CreationOptional<0 | 1 | 2>;
  declare dbpInterval: CreationOptional<number>;
  declare numberOfPulses: CreationOptional<number>;

  // NEW - the physical reader's OWN reported firmware version
  // (ModuleVer/ReaderVer from its getDeviceTheme request), captured
  // every time it calls in. This is genuinely different from
  // device_firmware_versions.version (which is what WE uploaded as
  // the target) - this column is what the hardware itself is
  // actually running right now, so the two can be compared and shown
  // side-by-side ("device: 1006, target: 1007 - update pending").
  declare reportedFirmwareVersion: string | null;
  declare reportedFirmwareAt: Date | null;

  // NEW (Ver24 vendor doc) - GET_BPARAM can now carry "reboot": 1, which
  // makes the card reader restart itself. rebootRequestedAt is set by an
  // admin pressing "Reboot reader"; rebootSentAt is stamped the first time
  // we actually hand reboot:1 to the reader; the reader's next DEV_INFO
  // (it sends one on every start-up) proves it restarted and clears both.
  declare rebootRequestedAt: Date | null;
  declare rebootSentAt: Date | null;

  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Device.init(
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
    macAddress: { type: DataTypes.STRING(20), allowNull: false },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    vipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    vipAuto: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
    machineNo: { type: DataTypes.STRING(20), allowNull: true },
    secretKey: { type: DataTypes.STRING(255), allowNull: true },
    softVersion: { type: DataTypes.STRING(20), allowNull: true },
    config: { type: DataTypes.JSON, allowNull: true },
    balanceCheckDevice: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
    deviceType: {
      type: DataTypes.ENUM("game", "soft_play"),
      allowNull: false,
      defaultValue: "game",
    },
    theme: { type: DataTypes.JSON, allowNull: true },
    ticketType: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
    dbpInterval: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 60,
    },
    numberOfPulses: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    reportedFirmwareVersion: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    reportedFirmwareAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    rebootRequestedAt: { type: DataTypes.DATE, allowNull: true },
    rebootSentAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "devices", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

// A reboot request older than this is ignored (and shown as expired in the
// admin UI) so a reader that never restarts can't be told to reboot forever.
export const REBOOT_REQUEST_TTL_MS = 15 * 60 * 1000;

export default Device;

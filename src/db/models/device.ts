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
// //   declare status: CreationOptional<"active" | "inactive">;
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
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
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

// // src/db/models/device.ts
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

// class Device extends Model<InferAttributes<Device>, InferCreationAttributes<Device>> {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare macAddress: string;
//   declare price: CreationOptional<string>;
//   declare status: CreationOptional<"active" | "inactive">;

//   // Reader protocol fields (vendor V19 doc)
//   declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
//   declare machineNo: CreationOptional<string | null>;
//   declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
//   declare softVersion: CreationOptional<string | null>;
//   declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
//   declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Device.init(
//   {
//     id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
//     tenantId: { type: DataTypes.UUID, allowNull: false, references: { model: Tenant, key: "id" } },
//     locationId: { type: DataTypes.UUID, allowNull: false, references: { model: Location, key: "id" } },
//     name: { type: DataTypes.STRING(150), allowNull: false },
//     macAddress: { type: DataTypes.STRING(20), allowNull: false },
//     price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
//     status: { type: DataTypes.ENUM("active", "inactive"), allowNull: false, defaultValue: "active" },
//     deviceId: { type: DataTypes.STRING(50), allowNull: true, unique: true },
//     machineNo: { type: DataTypes.STRING(20), allowNull: true },
//     secretKey: { type: DataTypes.STRING(255), allowNull: true },
//     softVersion: { type: DataTypes.STRING(20), allowNull: true },
//     config: { type: DataTypes.JSON, allowNull: true },
//     balanceCheckDevice: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 0 },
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
//   declare status: CreationOptional<"active" | "inactive">;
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
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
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

// src/db/models/device.ts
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
  declare status: CreationOptional<"active" | "inactive">;

  // Reader protocol fields (vendor V19 doc)
  declare deviceId: CreationOptional<string | null>; // vendor's own "ABCDEF" - not macAddress
  declare machineNo: CreationOptional<string | null>;
  declare secretKey: CreationOptional<string | null>; // = APIKEY, used for sign
  declare softVersion: CreationOptional<string | null>;
  declare config: CreationOptional<Record<string, unknown> | null>; // DEV_INFO overrides
  declare balanceCheckDevice: CreationOptional<0 | 1 | 2 | 3>; // §3.3 GET_BPARAM modes

  // NEW - distinguishes a soft-play entrance reader from a regular
  // game machine, on this SAME row, using the SAME confirm_play
  // event. 'config' already carries device-specific overrides (see
  // getDeviceInfo above), so the soft-play duration lives there too
  // as config.softPlayDurationMinutes rather than a new dedicated
  // column - one JSON blob for "extra settings a device might have,"
  // consistent with how config is already used.
  declare deviceType: CreationOptional<"game" | "soft_play">;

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
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "devices", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Device, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Device.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.hasMany(Device, { foreignKey: "locationId", onDelete: "RESTRICT" });
Device.belongsTo(Location, { foreignKey: "locationId", onDelete: "RESTRICT" });

export default Device;

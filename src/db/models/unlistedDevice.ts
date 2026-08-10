// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";

// class UnlistedDevice extends Model<
//   InferAttributes<UnlistedDevice>,
//   InferCreationAttributes<UnlistedDevice>
// > {
//   declare macAddress: string;
//   declare firstSeen: CreationOptional<Date>;
//   declare lastSeen: CreationOptional<Date>;
// }

// UnlistedDevice.init(
//   {
//     macAddress: {
//       type: DataTypes.STRING(20),
//       primaryKey: true,
//     },
//     firstSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     lastSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "unlisted_devices",
//     sequelize,
//     underscored: true,
//     timestamps: false, // first_seen/last_seen are managed manually, not Sequelize's default createdAt/updatedAt
//   },
// );

// // Deliberately NO .belongsTo()/.hasMany() here — unlisted_devices has no
// // tenant_id or location_id column, so there's nothing to associate yet.
// // The link to a real Device only happens at claim-time, by matching
// // macAddress values in application code (see createDevice()), not via
// // a database foreign key.

// export default UnlistedDevice;

// src/db/models/unlistedDevice.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class UnlistedDevice extends Model<
  InferAttributes<UnlistedDevice>,
  InferCreationAttributes<UnlistedDevice>
> {
  declare macAddress: string;
  declare deviceId: CreationOptional<string | null>; // vendor's deviceId, when known
  declare firstSeen: CreationOptional<Date>;
  declare lastSeen: CreationOptional<Date>;
}

UnlistedDevice.init(
  {
    macAddress: { type: DataTypes.STRING(20), primaryKey: true },
    deviceId: { type: DataTypes.STRING(50), allowNull: true },
    firstSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    lastSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "unlisted_devices",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default UnlistedDevice;

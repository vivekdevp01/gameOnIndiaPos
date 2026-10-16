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
// import Device from "./device";
// import Card from "./card";
// import User from "./user";

// class SoftPlaySession extends Model<
//   InferAttributes<SoftPlaySession>,
//   InferCreationAttributes<SoftPlaySession>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare deviceId: string;
//   declare cardId: string;
//   declare checkedInAt: Date;
//   // Snapshot of the device's soft-play duration AT check-in time -
//   // never re-read live, so changing the setting later can't alter a
//   // session already in progress.
//   declare durationMinutes: number;
//   declare status: CreationOptional<"active" | "checked_out">;
//   declare checkedOutAt: CreationOptional<Date | null>;
//   declare checkedOutBy: CreationOptional<string | null>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// SoftPlaySession.init(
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
//     deviceId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Device, key: "id" },
//     },
//     cardId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Card, key: "id" },
//     },
//     checkedInAt: { type: DataTypes.DATE, allowNull: false },
//     durationMinutes: { type: DataTypes.INTEGER, allowNull: false },
//     status: {
//       type: DataTypes.ENUM("active", "checked_out"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     checkedOutAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
//     checkedOutBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "soft_play_sessions",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(SoftPlaySession, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// SoftPlaySession.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });

// Location.hasMany(SoftPlaySession, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// SoftPlaySession.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// Device.hasMany(SoftPlaySession, {
//   foreignKey: "deviceId",
//   onDelete: "RESTRICT",
// });
// SoftPlaySession.belongsTo(Device, {
//   foreignKey: "deviceId",
//   onDelete: "RESTRICT",
// });

// Card.hasMany(SoftPlaySession, { foreignKey: "cardId", onDelete: "RESTRICT" });
// SoftPlaySession.belongsTo(Card, { foreignKey: "cardId", onDelete: "RESTRICT" });

// User.hasMany(SoftPlaySession, {
//   foreignKey: "checkedOutBy",
//   onDelete: "SET NULL",
// });
// SoftPlaySession.belongsTo(User, {
//   foreignKey: "checkedOutBy",
//   onDelete: "SET NULL",
//   as: "checkedOutByUser",
// });

// export default SoftPlaySession;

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
import Device from "./device";
import Card from "./card";
import User from "./user";

class SoftPlaySession extends Model<
  InferAttributes<SoftPlaySession>,
  InferCreationAttributes<SoftPlaySession>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare deviceId: string;
  declare cardId: string;
  declare checkedInAt: Date;
  // Snapshot of the device's soft-play duration AT check-in time -
  // never re-read live, so changing the setting later can't alter a
  // session already in progress.
  declare durationMinutes: number;
  declare status: CreationOptional<"active" | "checked_out">;
  declare checkedOutAt: CreationOptional<Date | null>;
  declare checkedOutBy: CreationOptional<string | null>;
  // NEW (pause/resume) - see the 20261016120000-add-soft-play-pause
  // migration. pausedAt is set while a specific child's countdown is
  // frozen, null while it's running; pausedSeconds accumulates every
  // past pause so the remaining-time math can subtract total dead
  // time regardless of how many times this session was paused.
  declare pausedAt: CreationOptional<Date | null>;
  declare pausedSeconds: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

SoftPlaySession.init(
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
    deviceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Device, key: "id" },
    },
    cardId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Card, key: "id" },
    },
    checkedInAt: { type: DataTypes.DATE, allowNull: false },
    durationMinutes: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM("active", "checked_out"),
      allowNull: false,
      defaultValue: "active",
    },
    checkedOutAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    checkedOutBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    pausedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    pausedSeconds: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "soft_play_sessions",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(SoftPlaySession, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
SoftPlaySession.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(SoftPlaySession, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
SoftPlaySession.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

Device.hasMany(SoftPlaySession, {
  foreignKey: "deviceId",
  onDelete: "RESTRICT",
});
SoftPlaySession.belongsTo(Device, {
  foreignKey: "deviceId",
  onDelete: "RESTRICT",
});

Card.hasMany(SoftPlaySession, { foreignKey: "cardId", onDelete: "RESTRICT" });
SoftPlaySession.belongsTo(Card, { foreignKey: "cardId", onDelete: "RESTRICT" });

User.hasMany(SoftPlaySession, {
  foreignKey: "checkedOutBy",
  onDelete: "SET NULL",
});
SoftPlaySession.belongsTo(User, {
  foreignKey: "checkedOutBy",
  onDelete: "SET NULL",
  as: "checkedOutByUser",
});

export default SoftPlaySession;

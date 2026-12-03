// // // src/db/models/priceSchedule.ts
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

// // class PriceSchedule extends Model<
// //   InferAttributes<PriceSchedule>,
// //   InferCreationAttributes<PriceSchedule>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare deviceIds: string[];
// //   declare ruleType: "one_off" | "recurring";
// //   declare newPrice: string;
// //   declare note: string | null;
// //   declare effectiveAt: Date | null;
// //   declare revertAt: Date | null;
// //   declare daysOfWeek: number[] | null;
// //   declare startTime: string | null;
// //   declare endTime: string | null;
// //   // Keyed by device id - {"device-uuid": "20.00", ...} - so a
// //   // multi-device schedule spanning devices with different starting
// //   // prices can revert each one to its own real original value, not a
// //   // single shared number.
// //   declare originalPrices: Record<string, string>;
// //   declare status: CreationOptional<
// //     "pending" | "active" | "applied" | "reverted" | "cancelled"
// //   >;
// //   // Explicit state the cron tick checks rather than inferring it from
// //   // a device's live price - see the migration's comment on this
// //   // column for why.
// //   declare currentlyActive: CreationOptional<boolean>;
// //   declare createdBy: string;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// // }

// // PriceSchedule.init(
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
// //     deviceIds: { type: DataTypes.JSON, allowNull: false },
// //     ruleType: {
// //       type: DataTypes.ENUM("one_off", "recurring"),
// //       allowNull: false,
// //     },
// //     newPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
// //     note: { type: DataTypes.STRING(255), allowNull: true },
// //     effectiveAt: { type: DataTypes.DATE, allowNull: true },
// //     revertAt: { type: DataTypes.DATE, allowNull: true },
// //     daysOfWeek: { type: DataTypes.JSON, allowNull: true },
// //     startTime: { type: DataTypes.TIME, allowNull: true },
// //     endTime: { type: DataTypes.TIME, allowNull: true },
// //     originalPrices: { type: DataTypes.JSON, allowNull: false },
// //     status: {
// //       type: DataTypes.ENUM(
// //         "pending",
// //         "active",
// //         "applied",
// //         "reverted",
// //         "cancelled",
// //       ),
// //       allowNull: false,
// //       defaultValue: "pending",
// //     },
// //     currentlyActive: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     createdBy: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: { model: User, key: "id" },
// //     },
// //     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
// //   },
// //   {
// //     tableName: "price_schedules",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(PriceSchedule, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // PriceSchedule.belongsTo(Tenant, {
// //   foreignKey: "tenantId",
// //   onDelete: "RESTRICT",
// // });

// // Location.hasMany(PriceSchedule, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });
// // PriceSchedule.belongsTo(Location, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });

// // User.hasMany(PriceSchedule, { foreignKey: "createdBy", onDelete: "RESTRICT" });
// // PriceSchedule.belongsTo(User, {
// //   foreignKey: "createdBy",
// //   onDelete: "RESTRICT",
// //   as: "creator",
// // });

// // export default PriceSchedule;

// // src/db/models/priceSchedule.ts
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

// class PriceSchedule extends Model<
//   InferAttributes<PriceSchedule>,
//   InferCreationAttributes<PriceSchedule>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare deviceIds: string[];
//   declare ruleType: "one_off" | "recurring";
//   // FIXED (Phase 1) - a schedule can now change the regular price,
//   // the VIP price, or both (createPriceScheduleSchema enforces "at
//   // least one of the two"), so newPrice is no longer always present -
//   // a VIP-only schedule leaves this null and only touches newVipPrice
//   // below.
//   declare newPrice: string | null;
//   // NEW (Phase 1) - lets a schedule change a device's VIP price too.
//   // Left null for a schedule that only touches the regular price, and
//   // applyDevicePrices/revertDevicePrices only ever write it to
//   // devices that actually HAVE a vipPrice configured - a device with
//   // no VIP tier is never given one just because it was swept up in a
//   // multi-device schedule.
//   declare newVipPrice: string | null;
//   declare note: string | null;
//   declare effectiveAt: Date | null;
//   declare revertAt: Date | null;
//   declare daysOfWeek: number[] | null;
//   declare startTime: string | null;
//   declare endTime: string | null;
//   // Keyed by device id - {"device-uuid": {"price": "20.00", "vipPrice":
//   // "35.00" | null}, ...} - so a multi-device schedule spanning
//   // devices with different starting (regular and/or VIP) prices can
//   // revert each one to its own real original values, not a single
//   // shared number. FIXED (Phase 1) - this used to be a flat
//   // {deviceId: "20.00"} map (regular price only); now each entry
//   // carries both prices so a VIP-touching schedule can revert VIP
//   // too, without losing the ability to revert regular-only schedules
//   // exactly as before.
//   declare originalPrices: Record<
//     string,
//     { price: string; vipPrice: string | null }
//   >;
//   declare status: CreationOptional<
//     "pending" | "active" | "applied" | "reverted" | "cancelled"
//   >;
//   // Explicit state the cron tick checks rather than inferring it from
//   // a device's live price - see the migration's comment on this
//   // column for why.
//   declare currentlyActive: CreationOptional<boolean>;
//   declare createdBy: string;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// PriceSchedule.init(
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
//     deviceIds: { type: DataTypes.JSON, allowNull: false },
//     ruleType: {
//       type: DataTypes.ENUM("one_off", "recurring"),
//       allowNull: false,
//     },
//     // FIXED (Phase 1) - allowNull: true now (was false). See the
//     // migration's MODIFY COLUMN for the matching DB-side change.
//     newPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     // NEW (Phase 1)
//     newVipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
//     note: { type: DataTypes.STRING(255), allowNull: true },
//     effectiveAt: { type: DataTypes.DATE, allowNull: true },
//     revertAt: { type: DataTypes.DATE, allowNull: true },
//     daysOfWeek: { type: DataTypes.JSON, allowNull: true },
//     startTime: { type: DataTypes.TIME, allowNull: true },
//     endTime: { type: DataTypes.TIME, allowNull: true },
//     originalPrices: { type: DataTypes.JSON, allowNull: false },
//     status: {
//       type: DataTypes.ENUM(
//         "pending",
//         "active",
//         "applied",
//         "reverted",
//         "cancelled",
//       ),
//       allowNull: false,
//       defaultValue: "pending",
//     },
//     currentlyActive: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "price_schedules",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(PriceSchedule, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// PriceSchedule.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });

// Location.hasMany(PriceSchedule, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// PriceSchedule.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(PriceSchedule, { foreignKey: "createdBy", onDelete: "RESTRICT" });
// PriceSchedule.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "RESTRICT",
//   as: "creator",
// });

// export default PriceSchedule;
// // src/db/models/priceSchedule.ts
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

// class PriceSchedule extends Model<
//   InferAttributes<PriceSchedule>,
//   InferCreationAttributes<PriceSchedule>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare deviceIds: string[];
//   declare ruleType: "one_off" | "recurring";
//   declare newPrice: string;
//   declare note: string | null;
//   declare effectiveAt: Date | null;
//   declare revertAt: Date | null;
//   declare daysOfWeek: number[] | null;
//   declare startTime: string | null;
//   declare endTime: string | null;
//   // Keyed by device id - {"device-uuid": "20.00", ...} - so a
//   // multi-device schedule spanning devices with different starting
//   // prices can revert each one to its own real original value, not a
//   // single shared number.
//   declare originalPrices: Record<string, string>;
//   declare status: CreationOptional<
//     "pending" | "active" | "applied" | "reverted" | "cancelled"
//   >;
//   // Explicit state the cron tick checks rather than inferring it from
//   // a device's live price - see the migration's comment on this
//   // column for why.
//   declare currentlyActive: CreationOptional<boolean>;
//   declare createdBy: string;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// PriceSchedule.init(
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
//     deviceIds: { type: DataTypes.JSON, allowNull: false },
//     ruleType: {
//       type: DataTypes.ENUM("one_off", "recurring"),
//       allowNull: false,
//     },
//     newPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
//     note: { type: DataTypes.STRING(255), allowNull: true },
//     effectiveAt: { type: DataTypes.DATE, allowNull: true },
//     revertAt: { type: DataTypes.DATE, allowNull: true },
//     daysOfWeek: { type: DataTypes.JSON, allowNull: true },
//     startTime: { type: DataTypes.TIME, allowNull: true },
//     endTime: { type: DataTypes.TIME, allowNull: true },
//     originalPrices: { type: DataTypes.JSON, allowNull: false },
//     status: {
//       type: DataTypes.ENUM(
//         "pending",
//         "active",
//         "applied",
//         "reverted",
//         "cancelled",
//       ),
//       allowNull: false,
//       defaultValue: "pending",
//     },
//     currentlyActive: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "price_schedules",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(PriceSchedule, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// PriceSchedule.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });

// Location.hasMany(PriceSchedule, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// PriceSchedule.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(PriceSchedule, { foreignKey: "createdBy", onDelete: "RESTRICT" });
// PriceSchedule.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "RESTRICT",
//   as: "creator",
// });

// export default PriceSchedule;

// src/db/models/priceSchedule.ts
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

class PriceSchedule extends Model<
  InferAttributes<PriceSchedule>,
  InferCreationAttributes<PriceSchedule>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare deviceIds: string[];
  declare ruleType: "one_off" | "recurring";
  // FIXED (Phase 1) - a schedule can now change the regular price,
  // the VIP price, or both (createPriceScheduleSchema enforces "at
  // least one of the two"), so newPrice is no longer always present -
  // a VIP-only schedule leaves this null and only touches newVipPrice
  // below.
  declare newPrice: string | null;
  // NEW (Phase 1) - lets a schedule change a device's VIP price too.
  // Left null for a schedule that only touches the regular price, and
  // applyDevicePrices/revertDevicePrices only ever write it to
  // devices that actually HAVE a vipPrice configured - a device with
  // no VIP tier is never given one just because it was swept up in a
  // multi-device schedule.
  declare newVipPrice: string | null;
  declare note: string | null;
  declare effectiveAt: Date | null;
  declare revertAt: Date | null;
  declare daysOfWeek: number[] | null;
  declare startTime: string | null;
  declare endTime: string | null;
  // Keyed by device id - {"device-uuid": {"price": "20.00", "vipPrice":
  // "35.00" | null}, ...} - so a multi-device schedule spanning
  // devices with different starting (regular and/or VIP) prices can
  // revert each one to its own real original values, not a single
  // shared number. FIXED (Phase 1) - this used to be a flat
  // {deviceId: "20.00"} map (regular price only); now each entry
  // carries both prices so a VIP-touching schedule can revert VIP
  // too, without losing the ability to revert regular-only schedules
  // exactly as before.
  declare originalPrices: Record<
    string,
    { price: string; vipPrice: string | null }
  >;
  declare status: CreationOptional<
    "pending" | "active" | "applied" | "reverted" | "cancelled"
  >;
  // Explicit state the cron tick checks rather than inferring it from
  // a device's live price - see the migration's comment on this
  // column for why.
  declare currentlyActive: CreationOptional<boolean>;
  // --- Scheduler v2 (all optional; old rows behave exactly as before) ---
  declare discountType: CreationOptional<"fixed" | "percent">;
  declare discountPercent: string | null;
  declare vipMode: "none" | "follow" | "same_percent" | "fixed" | null;
  declare validFrom: string | null;
  declare validUntil: string | null;
  // Zone the rule was created in. NULL = legacy rule (runs on server clock).
  declare timezone: string | null;
  // Captured when the schedule is APPLIED (not when it is created):
  // {deviceId: {price, vipPrice, appliedPrice, appliedVipPrice}}
  declare appliedSnapshot: Record<
    string,
    {
      price: string;
      vipPrice: string | null;
      appliedPrice: string | null;
      appliedVipPrice: string | null;
    }
  > | null;
  declare createdBy: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PriceSchedule.init(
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
    deviceIds: { type: DataTypes.JSON, allowNull: false },
    ruleType: {
      type: DataTypes.ENUM("one_off", "recurring"),
      allowNull: false,
    },
    // FIXED (Phase 1) - allowNull: true now (was false). See the
    // migration's MODIFY COLUMN for the matching DB-side change.
    newPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    // NEW (Phase 1)
    newVipPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    note: { type: DataTypes.STRING(255), allowNull: true },
    effectiveAt: { type: DataTypes.DATE, allowNull: true },
    revertAt: { type: DataTypes.DATE, allowNull: true },
    daysOfWeek: { type: DataTypes.JSON, allowNull: true },
    startTime: { type: DataTypes.TIME, allowNull: true },
    endTime: { type: DataTypes.TIME, allowNull: true },
    originalPrices: { type: DataTypes.JSON, allowNull: false },
    status: {
      type: DataTypes.ENUM(
        "pending",
        "active",
        "applied",
        "reverted",
        "cancelled",
      ),
      allowNull: false,
      defaultValue: "pending",
    },
    currentlyActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    discountType: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "fixed",
    },
    discountPercent: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    vipMode: { type: DataTypes.STRING(16), allowNull: true },
    validFrom: { type: DataTypes.DATEONLY, allowNull: true },
    validUntil: { type: DataTypes.DATEONLY, allowNull: true },
    timezone: { type: DataTypes.STRING(50), allowNull: true },
    appliedSnapshot: { type: DataTypes.JSON, allowNull: true },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "price_schedules",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(PriceSchedule, { foreignKey: "tenantId", onDelete: "RESTRICT" });
PriceSchedule.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Location.hasMany(PriceSchedule, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
PriceSchedule.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

User.hasMany(PriceSchedule, { foreignKey: "createdBy", onDelete: "RESTRICT" });
PriceSchedule.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "RESTRICT",
  as: "creator",
});

export default PriceSchedule;

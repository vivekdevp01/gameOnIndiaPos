// // src/db/models/booking.ts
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
// import Customer from "./customer";
// import Package from "./package";
// import PartyRoom from "./partyRoom";
// import Employee from "./employee";
// import User from "./user";

// class Booking extends Model<
//   InferAttributes<Booking>,
//   InferCreationAttributes<Booking>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   // Nullable now - a booking can be for a walk-in guest who was never
//   // registered as a full Customer record. Exactly one of customerId
//   // or guestName is expected to be set; enforced in the service, not
//   // the model, since Sequelize validators here would fight the
//   // create-then-associate pattern used elsewhere in this codebase.
//   declare customerId: string | null;
//   declare guestName: string | null;
//   declare guestPhone: string | null;
//   declare category: CreationOptional<
//     | "birthday_party"
//     | "anniversary"
//     | "corporate_event"
//     | "reunion"
//     | "get_together"
//     | "other"
//   >;
//   declare customCategory: string | null;
//   declare eventDate: string;
//   declare startTime: string; // "14:00:00"
//   declare durationHours: string; // DECIMAL returns as string from mysql2
//   declare guestsAdults: CreationOptional<number>;
//   declare guestsChildren: CreationOptional<number>;
//   declare packageId: string | null;
//   // Point-in-time copy of {id, name, type, basePrice, bonusValue,
//   // guestCount, durationHours} at booking time - see the migration's
//   // comment on this column for why it's not just a live join.
//   declare packageSnapshot: Record<string, any> | null;
//   declare price: CreationOptional<string>;
//   declare roomId: string | null;
//   declare hostId: string | null;
//   declare status: CreationOptional<
//     "requested" | "confirmed" | "completed" | "cancelled"
//   >;
//   declare source: CreationOptional<"in_store" | "online">;
//   declare notes: string | null;
//   declare createdByUserId: string | null;
//   declare confirmedBy: string | null;
//   declare confirmedAt: Date | null;
//   declare cancelledBy: string | null;
//   declare cancelledAt: Date | null;
//   declare cancelledReason: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Booking.init(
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
//     customerId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Customer, key: "id" },
//     },
//     guestName: { type: DataTypes.STRING(150), allowNull: true },
//     guestPhone: { type: DataTypes.STRING(20), allowNull: true },
//     category: {
//       type: DataTypes.ENUM(
//         "birthday_party",
//         "anniversary",
//         "corporate_event",
//         "reunion",
//         "get_together",
//         "other",
//       ),
//       allowNull: false,
//       defaultValue: "other",
//     },
//     customCategory: { type: DataTypes.STRING(100), allowNull: true },
//     eventDate: { type: DataTypes.DATEONLY, allowNull: false },
//     startTime: { type: DataTypes.TIME, allowNull: false },
//     durationHours: { type: DataTypes.DECIMAL(4, 1), allowNull: false },
//     guestsAdults: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     guestsChildren: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     packageId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Package, key: "id" },
//     },
//     packageSnapshot: { type: DataTypes.JSON, allowNull: true },
//     price: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     roomId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: PartyRoom, key: "id" },
//     },
//     hostId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: Employee, key: "id" },
//     },
//     status: {
//       type: DataTypes.ENUM("requested", "confirmed", "completed", "cancelled"),
//       allowNull: false,
//       defaultValue: "requested",
//     },
//     source: {
//       type: DataTypes.ENUM("in_store", "online"),
//       allowNull: false,
//       defaultValue: "in_store",
//     },
//     notes: { type: DataTypes.TEXT, allowNull: true },
//     createdByUserId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     confirmedBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     confirmedAt: { type: DataTypes.DATE, allowNull: true },
//     cancelledBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     cancelledAt: { type: DataTypes.DATE, allowNull: true },
//     cancelledReason: { type: DataTypes.TEXT, allowNull: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   { tableName: "bookings", sequelize, underscored: true, timestamps: true },
// );

// Tenant.hasMany(Booking, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Booking.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Location.hasMany(Booking, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Booking.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// Customer.hasMany(Booking, { foreignKey: "customerId", onDelete: "RESTRICT" });
// Booking.belongsTo(Customer, {
//   foreignKey: "customerId",
//   onDelete: "RESTRICT",
// });

// Package.hasMany(Booking, {
//   foreignKey: "packageId",
//   as: "Bookings",
//   onDelete: "SET NULL",
// });
// Booking.belongsTo(Package, { foreignKey: "packageId", onDelete: "SET NULL" });

// PartyRoom.hasMany(Booking, { foreignKey: "roomId", onDelete: "SET NULL" });
// Booking.belongsTo(PartyRoom, {
//   foreignKey: "roomId",
//   as: "Room",
//   onDelete: "SET NULL",
// });

// // Explicit alias - Employee already has other associations elsewhere
// // in the app (e.g. attendance), and House Rule #1 here is that two
// // associations sharing a default alias fail silently, so every
// // association on a shared model gets its own explicit `as`.
// Employee.hasMany(Booking, {
//   foreignKey: "hostId",
//   as: "HostedBookings",
//   onDelete: "SET NULL",
// });
// Booking.belongsTo(Employee, {
//   foreignKey: "hostId",
//   as: "Host",
//   onDelete: "SET NULL",
// });

// User.hasMany(Booking, {
//   foreignKey: "createdByUserId",
//   as: "CreatedBookings",
//   onDelete: "SET NULL",
// });
// Booking.belongsTo(User, {
//   foreignKey: "createdByUserId",
//   as: "CreatedByUser",
//   onDelete: "SET NULL",
// });

// User.hasMany(Booking, {
//   foreignKey: "confirmedBy",
//   as: "ConfirmedBookings",
//   onDelete: "SET NULL",
// });
// Booking.belongsTo(User, {
//   foreignKey: "confirmedBy",
//   as: "ConfirmedByUser",
//   onDelete: "SET NULL",
// });

// User.hasMany(Booking, {
//   foreignKey: "cancelledBy",
//   as: "CancelledBookings",
//   onDelete: "SET NULL",
// });
// Booking.belongsTo(User, {
//   foreignKey: "cancelledBy",
//   as: "CancelledByUser",
//   onDelete: "SET NULL",
// });

// export default Booking;

// src/db/models/booking.ts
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
import Customer from "./customer";
import Package from "./package";
import PartyRoom from "./partyRoom";
import Employee from "./employee";
import User from "./user";

class Booking extends Model<
  InferAttributes<Booking>,
  InferCreationAttributes<Booking>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  // Nullable now - a booking can be for a walk-in guest who was never
  // registered as a full Customer record. Exactly one of customerId
  // or guestName is expected to be set; enforced in the service, not
  // the model, since Sequelize validators here would fight the
  // create-then-associate pattern used elsewhere in this codebase.
  declare customerId: string | null;
  declare guestName: string | null;
  declare guestPhone: string | null;
  declare category: CreationOptional<
    | "birthday_party"
    | "anniversary"
    | "corporate_event"
    | "reunion"
    | "get_together"
    | "other"
  >;
  declare customCategory: string | null;
  declare eventDate: string;
  declare startTime: string; // "14:00:00"
  declare durationHours: string; // DECIMAL returns as string from mysql2
  declare guestsAdults: CreationOptional<number>;
  declare guestsChildren: CreationOptional<number>;
  declare packageId: string | null;
  // Point-in-time copy of {id, name, type, basePrice, bonusValue,
  // guestCount, durationHours} at booking time - see the migration's
  // comment on this column for why it's not just a live join.
  declare packageSnapshot: Record<string, any> | null;
  declare price: CreationOptional<string>;
  declare roomId: string | null;
  declare hostId: string | null;
  declare status: CreationOptional<
    "requested" | "confirmed" | "completed" | "cancelled"
  >;
  declare source: CreationOptional<"in_store" | "online">;
  declare notes: string | null;
  declare createdByUserId: string | null;
  declare confirmedBy: string | null;
  declare confirmedAt: Date | null;
  declare cancelledBy: string | null;
  declare cancelledAt: Date | null;
  declare cancelledReason: string | null;
  declare advanceForfeited: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Booking.init(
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
    customerId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Customer, key: "id" },
    },
    guestName: { type: DataTypes.STRING(150), allowNull: true },
    guestPhone: { type: DataTypes.STRING(20), allowNull: true },
    category: {
      type: DataTypes.ENUM(
        "birthday_party",
        "anniversary",
        "corporate_event",
        "reunion",
        "get_together",
        "other",
      ),
      allowNull: false,
      defaultValue: "other",
    },
    customCategory: { type: DataTypes.STRING(100), allowNull: true },
    eventDate: { type: DataTypes.DATEONLY, allowNull: false },
    startTime: { type: DataTypes.TIME, allowNull: false },
    durationHours: { type: DataTypes.DECIMAL(4, 1), allowNull: false },
    guestsAdults: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    guestsChildren: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    packageId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Package, key: "id" },
    },
    packageSnapshot: { type: DataTypes.JSON, allowNull: true },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    roomId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: PartyRoom, key: "id" },
    },
    hostId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: Employee, key: "id" },
    },
    status: {
      type: DataTypes.ENUM("requested", "confirmed", "completed", "cancelled"),
      allowNull: false,
      defaultValue: "requested",
    },
    source: {
      type: DataTypes.ENUM("in_store", "online"),
      allowNull: false,
      defaultValue: "in_store",
    },
    notes: { type: DataTypes.TEXT, allowNull: true },
    createdByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    confirmedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    confirmedAt: { type: DataTypes.DATE, allowNull: true },
    cancelledBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    cancelledAt: { type: DataTypes.DATE, allowNull: true },
    cancelledReason: { type: DataTypes.TEXT, allowNull: true },
    advanceForfeited: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "bookings", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(Booking, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Booking.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Location.hasMany(Booking, { foreignKey: "locationId", onDelete: "RESTRICT" });
Booking.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

Customer.hasMany(Booking, { foreignKey: "customerId", onDelete: "RESTRICT" });
Booking.belongsTo(Customer, {
  foreignKey: "customerId",
  onDelete: "RESTRICT",
});

Package.hasMany(Booking, {
  foreignKey: "packageId",
  as: "Bookings",
  onDelete: "SET NULL",
});
Booking.belongsTo(Package, { foreignKey: "packageId", onDelete: "SET NULL" });

PartyRoom.hasMany(Booking, { foreignKey: "roomId", onDelete: "SET NULL" });
Booking.belongsTo(PartyRoom, {
  foreignKey: "roomId",
  as: "Room",
  onDelete: "SET NULL",
});

// Explicit alias - Employee already has other associations elsewhere
// in the app (e.g. attendance), and House Rule #1 here is that two
// associations sharing a default alias fail silently, so every
// association on a shared model gets its own explicit `as`.
Employee.hasMany(Booking, {
  foreignKey: "hostId",
  as: "HostedBookings",
  onDelete: "SET NULL",
});
Booking.belongsTo(Employee, {
  foreignKey: "hostId",
  as: "Host",
  onDelete: "SET NULL",
});

User.hasMany(Booking, {
  foreignKey: "createdByUserId",
  as: "CreatedBookings",
  onDelete: "SET NULL",
});
Booking.belongsTo(User, {
  foreignKey: "createdByUserId",
  as: "CreatedByUser",
  onDelete: "SET NULL",
});

User.hasMany(Booking, {
  foreignKey: "confirmedBy",
  as: "ConfirmedBookings",
  onDelete: "SET NULL",
});
Booking.belongsTo(User, {
  foreignKey: "confirmedBy",
  as: "ConfirmedByUser",
  onDelete: "SET NULL",
});

User.hasMany(Booking, {
  foreignKey: "cancelledBy",
  as: "CancelledBookings",
  onDelete: "SET NULL",
});
Booking.belongsTo(User, {
  foreignKey: "cancelledBy",
  as: "CancelledByUser",
  onDelete: "SET NULL",
});

export default Booking;

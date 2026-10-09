// // src/db/models/deviceTicketEvent.ts
// //
// // A raw, card-independent record of every WIN_TICKETS call a reader
// // has ever sent - see the migration's own comment for the full "why"
// // (physical-ticket machines, ticketType=1, send no cardNo at all per
// // the vendor's own API doc, so wallet_transactions - cardId NOT
// // NULL - had nowhere to record those wins). This table is the single
// // source of truth for "how many tickets has THIS machine dispensed",
// // used by card.service.ts's getGameReport for its per-device ticket
// // columns, deliberately not the same table a card's own ticket
// // balance is tracked in.
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Device from "./device";
// import Location from "./location";

// class DeviceTicketEvent extends Model<
//   InferAttributes<DeviceTicketEvent>,
//   InferCreationAttributes<DeviceTicketEvent>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare deviceId: string;
//   declare locationId: string;
//   // The reader's own requestId - deduplication key (see the
//   // migration's unique constraint on device_id + request_id).
//   declare requestId: string;
//   declare ticketsWon: number;
//   // 0 = E-ticket (a card WAS involved in this same win - it's also
//   // recorded in wallet_transactions as a "ticket_credit" row).
//   // 1 = Physical ticket (no card - this row is the ONLY record of it).
//   declare ticketType: CreationOptional<0 | 1>;
//   declare createdAt: CreationOptional<Date>;
// }

// DeviceTicketEvent.init(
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
//     deviceId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Device, key: "id" },
//     },
//     locationId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: Location, key: "id" },
//     },
//     requestId: { type: DataTypes.STRING(32), allowNull: false },
//     ticketsWon: { type: DataTypes.INTEGER, allowNull: false },
//     ticketType: {
//       type: DataTypes.TINYINT,
//       allowNull: false,
//       defaultValue: 1,
//     },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "device_ticket_events",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//     updatedAt: false, // an event is written once and never changes - no updated_at needed
//   },
// );

// Tenant.hasMany(DeviceTicketEvent, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// DeviceTicketEvent.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });

// Device.hasMany(DeviceTicketEvent, {
//   foreignKey: "deviceId",
//   onDelete: "RESTRICT",
// });
// DeviceTicketEvent.belongsTo(Device, {
//   foreignKey: "deviceId",
//   onDelete: "RESTRICT",
// });

// Location.hasMany(DeviceTicketEvent, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });
// DeviceTicketEvent.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// export default DeviceTicketEvent;
// src/db/models/deviceTicketEvent.ts
//
// A raw, card-independent record of every WIN_TICKETS call a reader
// has ever sent - see the migration's own comment for the full "why"
// (physical-ticket machines, ticketType=1, send no cardNo at all per
// the vendor's own API doc, so wallet_transactions - cardId NOT
// NULL - had nowhere to record those wins). This table is the single
// source of truth for "how many tickets has THIS machine dispensed",
// used by card.service.ts's getGameReport for its per-device ticket
// columns, deliberately not the same table a card's own ticket
// balance is tracked in.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Device from "./device";
import Location from "./location";

class DeviceTicketEvent extends Model<
  InferAttributes<DeviceTicketEvent>,
  InferCreationAttributes<DeviceTicketEvent>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare deviceId: string;
  declare locationId: string;
  // The reader's own requestId - deduplication key (see the
  // migration's unique constraint on device_id + request_id).
  declare requestId: string;
  declare ticketsWon: number;
  // 0 = E-ticket (a card WAS involved in this same win - it's also
  // recorded in wallet_transactions as a "ticket_credit" row).
  // 1 = Physical ticket (no card - this row is the ONLY record of it).
  // 2 = Gift (Ver23 vendor doc addition, 2026-09-29) - behaves exactly
  // like Physical: no card, cardNo arrives empty, this row is the
  // ONLY record of it. Kept as its own value (not folded into
  // Physical) specifically so getGameReport can report physical-
  // ticket and gift counts separately, per device, for inventory.
  declare ticketType: CreationOptional<0 | 1 | 2>;
  declare createdAt: CreationOptional<Date>;
}

DeviceTicketEvent.init(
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
    deviceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Device, key: "id" },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: Location, key: "id" },
    },
    requestId: { type: DataTypes.STRING(32), allowNull: false },
    ticketsWon: { type: DataTypes.INTEGER, allowNull: false },
    ticketType: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
    },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "device_ticket_events",
    sequelize,
    underscored: true,
    timestamps: true,
    updatedAt: false, // an event is written once and never changes - no updated_at needed
  },
);

Tenant.hasMany(DeviceTicketEvent, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
DeviceTicketEvent.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

Device.hasMany(DeviceTicketEvent, {
  foreignKey: "deviceId",
  onDelete: "RESTRICT",
});
DeviceTicketEvent.belongsTo(Device, {
  foreignKey: "deviceId",
  onDelete: "RESTRICT",
});

Location.hasMany(DeviceTicketEvent, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});
DeviceTicketEvent.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

export default DeviceTicketEvent;

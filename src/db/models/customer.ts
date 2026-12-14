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

// // class Customer extends Model<
// //   InferAttributes<Customer>,
// //   InferCreationAttributes<Customer>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare locationId: string;
// //   declare name: string;
// //   declare phone: string;
// //   declare email: string | null;
// //   declare dob: string | null; // DATEONLY comes back as a string, not a Date
// //   declare createdBy: string | null;
// //   declare legacyGuid: string | null; // old FunSquare GUID, for data-migration traceability
// //   declare isVip: CreationOptional<boolean>;
// //   // NEW - null until the customer completes first-time OTP verification
// //   // and sets a password (see customerAuth.service.ts's
// //   // setInitialPassword). A null value is how the portal's verifyOtp
// //   // response knows to send someone to "set your password" instead of
// //   // straight back to the login screen.
// //   declare passwordHash: string | null;
// //   declare pushToken: string | null;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Customer.init(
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
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: false,
// //     },
// //     email: {
// //       type: DataTypes.STRING(150),
// //       allowNull: true,
// //     },
// //     dob: {
// //       type: DataTypes.DATEONLY,
// //       allowNull: true,
// //     },
// //     isVip: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     },
// //     passwordHash: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     pushToken: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     createdBy: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: { model: User, key: "id" },
// //     },
// //     legacyGuid: {
// //       type: DataTypes.STRING(100),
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
// //     tableName: "customers",
// //     sequelize,
// //     underscored: true, // locationId -> location_id, legacyGuid -> legacy_guid, etc.
// //     timestamps: true,
// //   },
// // );

// // // Associations
// // Tenant.hasMany(Customer, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Customer.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // Location.hasMany(Customer, { foreignKey: "locationId", onDelete: "RESTRICT" });
// // Customer.belongsTo(Location, {
// //   foreignKey: "locationId",
// //   onDelete: "RESTRICT",
// // });

// // User.hasMany(Customer, { foreignKey: "createdBy", onDelete: "SET NULL" });
// // Customer.belongsTo(User, {
// //   foreignKey: "createdBy",
// //   onDelete: "SET NULL",
// //   as: "creator",
// // });

// // export default Customer;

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

// class Customer extends Model<
//   InferAttributes<Customer>,
//   InferCreationAttributes<Customer>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare phone: string;
//   declare email: string | null;
//   declare dob: string | null; // DATEONLY comes back as a string, not a Date
//   declare createdBy: string | null;
//   declare legacyGuid: string | null; // old FunSquare GUID, for data-migration traceability
//   declare isVip: CreationOptional<boolean>;
//    // 'auto' = threshold rule decides; 'on'/'off' = superadmin override (see vip.service.ts)
//   declare vipMode: CreationOptional<"auto" | "on" | "off">;
//   // NEW - true = this customer must NOT receive marketing WhatsApp
//   // messages (birthday wishes etc.). Default false. Added by the
//   // 20261110090000-add-birthday-wishes migration.
//   declare marketingOptOut: CreationOptional<boolean>;
//   // NEW - null until the customer completes first-time OTP verification
//   // and sets a password (see customerAuth.service.ts's
//   // setInitialPassword). A null value is how the portal's verifyOtp
//   // response knows to send someone to "set your password" instead of
//   // straight back to the login screen.
//   declare passwordHash: string | null;
//   declare pushToken: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Customer.init(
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
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: false,
//     },
//     email: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     dob: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     isVip: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//      vipMode: {
//       type: DataTypes.ENUM("auto", "on", "off"),
//       allowNull: false,
//       defaultValue: "auto",
//       field: "vip_mode",
//     },
//     marketingOptOut: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     passwordHash: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     pushToken: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     legacyGuid: {
//       type: DataTypes.STRING(100),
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
//     tableName: "customers",
//     sequelize,
//     underscored: true, // locationId -> location_id, legacyGuid -> legacy_guid, etc.
//     timestamps: true,
//   },
// );

// // Associations
// Tenant.hasMany(Customer, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Customer.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Location.hasMany(Customer, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Customer.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(Customer, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Customer.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Customer;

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

// class Customer extends Model<
//   InferAttributes<Customer>,
//   InferCreationAttributes<Customer>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare locationId: string;
//   declare name: string;
//   declare phone: string;
//   declare email: string | null;
//   declare dob: string | null; // DATEONLY comes back as a string, not a Date
//   declare createdBy: string | null;
//   declare legacyGuid: string | null; // old FunSquare GUID, for data-migration traceability
//   declare isVip: CreationOptional<boolean>;
//   // NEW - null until the customer completes first-time OTP verification
//   // and sets a password (see customerAuth.service.ts's
//   // setInitialPassword). A null value is how the portal's verifyOtp
//   // response knows to send someone to "set your password" instead of
//   // straight back to the login screen.
//   declare passwordHash: string | null;
//   declare pushToken: string | null;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Customer.init(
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
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: false,
//     },
//     email: {
//       type: DataTypes.STRING(150),
//       allowNull: true,
//     },
//     dob: {
//       type: DataTypes.DATEONLY,
//       allowNull: true,
//     },
//     isVip: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     },
//     passwordHash: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     pushToken: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     createdBy: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: { model: User, key: "id" },
//     },
//     legacyGuid: {
//       type: DataTypes.STRING(100),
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
//     tableName: "customers",
//     sequelize,
//     underscored: true, // locationId -> location_id, legacyGuid -> legacy_guid, etc.
//     timestamps: true,
//   },
// );

// // Associations
// Tenant.hasMany(Customer, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Customer.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Location.hasMany(Customer, { foreignKey: "locationId", onDelete: "RESTRICT" });
// Customer.belongsTo(Location, {
//   foreignKey: "locationId",
//   onDelete: "RESTRICT",
// });

// User.hasMany(Customer, { foreignKey: "createdBy", onDelete: "SET NULL" });
// Customer.belongsTo(User, {
//   foreignKey: "createdBy",
//   onDelete: "SET NULL",
//   as: "creator",
// });

// export default Customer;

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

class Customer extends Model<
  InferAttributes<Customer>,
  InferCreationAttributes<Customer>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare locationId: string;
  declare name: string;
  declare phone: string;
  declare email: string | null;
  declare dob: string | null; // DATEONLY comes back as a string, not a Date
  declare createdBy: string | null;
  declare legacyGuid: string | null; // old FunSquare GUID, for data-migration traceability
  declare isVip: CreationOptional<boolean>;
  // 'auto' = threshold rule decides; 'on'/'off' = superadmin override (see vip.service.ts)
  declare vipMode: CreationOptional<"auto" | "on" | "off">;
  // NEW - true = this customer must NOT receive marketing WhatsApp
  // messages (birthday wishes etc.). Default false. Added by the
  // 20261110090000-add-birthday-wishes migration.
  declare marketingOptOut: CreationOptional<boolean>;
  // NEW - null until the customer completes first-time OTP verification
  // and sets a password (see customerAuth.service.ts's
  // setInitialPassword). A null value is how the portal's verifyOtp
  // response knows to send someone to "set your password" instead of
  // straight back to the login screen.
  declare passwordHash: string | null;
  declare pushToken: string | null;
  // NEW - true only for a branch's "Walk-in Sales" account (Quick Sale).
  declare isSystemAccount: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Customer.init(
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
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    dob: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    isVip: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    vipMode: {
      type: DataTypes.ENUM("auto", "on", "off"),
      allowNull: false,
      defaultValue: "auto",
      field: "vip_mode",
    },
    marketingOptOut: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    pushToken: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    isSystemAccount: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: User, key: "id" },
    },
    legacyGuid: {
      type: DataTypes.STRING(100),
      allowNull: true,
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
    tableName: "customers",
    sequelize,
    underscored: true, // locationId -> location_id, legacyGuid -> legacy_guid, etc.
    timestamps: true,
  },
);

// Associations
Tenant.hasMany(Customer, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Customer.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Location.hasMany(Customer, { foreignKey: "locationId", onDelete: "RESTRICT" });
Customer.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "RESTRICT",
});

User.hasMany(Customer, { foreignKey: "createdBy", onDelete: "SET NULL" });
Customer.belongsTo(User, {
  foreignKey: "createdBy",
  onDelete: "SET NULL",
  as: "creator",
});

export default Customer;

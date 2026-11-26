// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";
// // import Role from "./role";

// // class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string | null; // NULL only for platform_admin
// //   declare roleId: string;
// //   declare name: string;
// //   declare username: string;
// //   declare passwordHash: string;
// //   declare isActive: CreationOptional<boolean>;
// //   declare kioskLocked: CreationOptional<boolean>; // NEW
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // User.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: true,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     roleId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Role,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     username: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //       unique: true,
// //     },
// //     passwordHash: {
// //       type: DataTypes.STRING(255),
// //       allowNull: false,
// //     },
// //     isActive: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: true,
// //     },
// //     kioskLocked: {
// //       type: DataTypes.BOOLEAN,
// //       allowNull: false,
// //       defaultValue: false,
// //     }, // NEW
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
// //     tableName: "users",
// //     sequelize,
// //     underscored: true, // passwordHash -> password_hash, isActive -> is_active
// //     timestamps: true,
// //   },
// // );

// // // Associations
// // Tenant.hasMany(User, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // User.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // Role.hasMany(User, { foreignKey: "roleId", onDelete: "RESTRICT" });
// // User.belongsTo(Role, { foreignKey: "roleId", onDelete: "RESTRICT" });

// // export default User;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Role from "./role";

// class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
//   declare id: CreationOptional<string>;
//   declare tenantId: string | null; // NULL only for platform_admin
//   declare roleId: string;
//   declare name: string;
//   declare username: string;
//   declare passwordHash: string;
//   declare isActive: CreationOptional<boolean>;
//   declare kioskLocked: CreationOptional<boolean>; // NEW
//   // Phase 1A - login hardening
//   declare tokenVersion: CreationOptional<number>; // bump = log out everywhere
//   declare failedLoginCount: CreationOptional<number>; // consecutive wrong passwords
//   declare lockedUntil: Date | null; // temporary lockout, NULL = not locked
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// User.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     roleId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Role,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     username: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//       unique: true,
//     },
//     passwordHash: {
//       type: DataTypes.STRING(255),
//       allowNull: false,
//     },
//     isActive: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//     },
//     kioskLocked: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     }, // NEW
//     tokenVersion: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     failedLoginCount: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     lockedUntil: {
//       type: DataTypes.DATE,
//       allowNull: true,
//       defaultValue: null,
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
//     tableName: "users",
//     sequelize,
//     underscored: true, // passwordHash -> password_hash, isActive -> is_active
//     timestamps: true,
//   },
// );

// // Associations
// Tenant.hasMany(User, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// User.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Role.hasMany(User, { foreignKey: "roleId", onDelete: "RESTRICT" });
// User.belongsTo(Role, { foreignKey: "roleId", onDelete: "RESTRICT" });

// export default User;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";
// import Role from "./role";

// class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
//   declare id: CreationOptional<string>;
//   declare tenantId: string | null; // NULL only for platform_admin
//   declare roleId: string;
//   declare name: string;
//   declare username: string;
//   declare passwordHash: string;
//   declare isActive: CreationOptional<boolean>;
//   declare kioskLocked: CreationOptional<boolean>; // NEW
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// User.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: true,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     roleId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Role,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     username: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//       unique: true,
//     },
//     passwordHash: {
//       type: DataTypes.STRING(255),
//       allowNull: false,
//     },
//     isActive: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: true,
//     },
//     kioskLocked: {
//       type: DataTypes.BOOLEAN,
//       allowNull: false,
//       defaultValue: false,
//     }, // NEW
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
//     tableName: "users",
//     sequelize,
//     underscored: true, // passwordHash -> password_hash, isActive -> is_active
//     timestamps: true,
//   },
// );

// // Associations
// Tenant.hasMany(User, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// User.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// Role.hasMany(User, { foreignKey: "roleId", onDelete: "RESTRICT" });
// User.belongsTo(Role, { foreignKey: "roleId", onDelete: "RESTRICT" });

// export default User;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";
import Role from "./role";

class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<string>;
  declare tenantId: string | null; // NULL only for platform_admin
  declare roleId: string;
  declare name: string;
  declare username: string;
  declare passwordHash: string;
  declare isActive: CreationOptional<boolean>;
  declare kioskLocked: CreationOptional<boolean>; // NEW
  // Phase 1A - login hardening
  declare tokenVersion: CreationOptional<number>; // bump = log out everywhere
  declare failedLoginCount: CreationOptional<number>; // consecutive wrong passwords
  declare lockedUntil: Date | null; // temporary lockout, NULL = not locked
  // Phase 3 (two-step verification) - see utils/totp.ts and
  // services/twoFactor.service.ts. All optional; none is ever sent to a client.
  declare twofaSecret: CreationOptional<string | null>; // sealed (encrypted)
  declare twofaConfirmedAt: CreationOptional<Date | null>; // NULL = not linked
  declare twofaRequired: CreationOptional<boolean>; // a code is asked at sign-in
  declare twofaRequiredBy: CreationOptional<string | null>; // self|owner|platform
  declare twofaLastStep: CreationOptional<number | null>; // replay guard
  declare twofaFailedCount: CreationOptional<number>;
  declare twofaLockedUntil: CreationOptional<Date | null>;
  declare twofaPendingSecret: CreationOptional<string | null>; // new phone, not yet proved
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: Tenant,
        key: "id",
      },
    },
    roleId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: Role,
        key: "id",
      },
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    kioskLocked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    }, // NEW
    tokenVersion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    failedLoginCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lockedUntil: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
    twofaSecret: { type: DataTypes.STRING(255), allowNull: true },
    twofaConfirmedAt: { type: DataTypes.DATE, allowNull: true },
    twofaRequired: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    twofaRequiredBy: { type: DataTypes.STRING(20), allowNull: true },
    twofaLastStep: { type: DataTypes.INTEGER, allowNull: true },
    twofaFailedCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    twofaLockedUntil: { type: DataTypes.DATE, allowNull: true },
    twofaPendingSecret: { type: DataTypes.STRING(255), allowNull: true },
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
    tableName: "users",
    sequelize,
    underscored: true, // passwordHash -> password_hash, isActive -> is_active
    timestamps: true,
  },
);

// Associations
Tenant.hasMany(User, { foreignKey: "tenantId", onDelete: "RESTRICT" });
User.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

Role.hasMany(User, { foreignKey: "roleId", onDelete: "RESTRICT" });
User.belongsTo(Role, { foreignKey: "roleId", onDelete: "RESTRICT" });

export default User;

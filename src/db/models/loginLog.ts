// // src/db/models/loginLog.ts
// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import User from "./user";

// class LoginLog extends Model<
//   InferAttributes<LoginLog>,
//   InferCreationAttributes<LoginLog>
// > {
//   declare id: CreationOptional<string>;
//   declare userId: string;
//   declare tenantId: string | null;
//   declare roleName: string;
//   declare action: "login" | "logout";
//   declare ipAddress: string | null;
//   declare userAgent: string | null;
//   declare createdAt: CreationOptional<Date>;
// }

// LoginLog.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     userId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: { model: User, key: "id" },
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: true, // null for platform_admin
//     },
//     roleName: {
//       type: DataTypes.STRING(50),
//       allowNull: false,
//     },
//     action: {
//       type: DataTypes.ENUM("login", "logout"),
//       allowNull: false,
//     },
//     ipAddress: {
//       type: DataTypes.STRING(64),
//       allowNull: true,
//     },
//     userAgent: {
//       type: DataTypes.STRING(500),
//       allowNull: true,
//     },
//     createdAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//   },
//   {
//     tableName: "login_logs",
//     sequelize,
//     underscored: true,
//     timestamps: false, // only createdAt tracked - a log entry is never updated
//   },
// );

// User.hasMany(LoginLog, { foreignKey: "userId", onDelete: "CASCADE" });
// LoginLog.belongsTo(User, { foreignKey: "userId" });

// export default LoginLog;

// src/db/models/loginLog.ts
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import User from "./user";

class LoginLog extends Model<
  InferAttributes<LoginLog>,
  InferCreationAttributes<LoginLog>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare tenantId: string | null;
  declare roleName: string;
  declare action: "login" | "logout" | "login_failed";
  declare reason: string | null; // why a login_failed happened, else NULL
  declare ipAddress: string | null;
  declare userAgent: string | null;
  declare createdAt: CreationOptional<Date>;
}

LoginLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: User, key: "id" },
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: true, // null for platform_admin
    },
    roleName: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    action: {
      type: DataTypes.ENUM("login", "logout", "login_failed"),
      allowNull: false,
    },
    reason: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "login_logs",
    sequelize,
    underscored: true,
    timestamps: false, // only createdAt tracked - a log entry is never updated
  },
);

User.hasMany(LoginLog, { foreignKey: "userId", onDelete: "CASCADE" });
LoginLog.belongsTo(User, { foreignKey: "userId" });

export default LoginLog;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";

// class Role extends Model<InferAttributes<Role>, InferCreationAttributes<Role>> {
//   declare id: CreationOptional<string>;
//   declare name: "platform_admin" | "tenant_super_admin" | "location_admin" | "cashier";
//   declare scopeLevel: "platform" | "tenant" | "location";
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// Role.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     name: {
//       type: DataTypes.STRING(50),
//       allowNull: false,
//       unique: true,
//     },
//     scopeLevel: {
//       type: DataTypes.ENUM("platform", "tenant", "location"),
//       allowNull: false,
//     },
//     createdAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//     updatedAt: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//   },
//   {
//     tableName: "roles",
//     sequelize,
//     underscored: true, // scopeLevel -> scope_level
//     timestamps: true,
//     // no deletedAt here - the roles table has no deleted_at column,
//     // roles are a fixed lookup set, not something you soft-delete per row
//   },
// );

// export default Role;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import { RoleKey } from "../../constants/roles.registry";

class Role extends Model<InferAttributes<Role>, InferCreationAttributes<Role>> {
  declare id: CreationOptional<string>;
  declare name: RoleKey;
  declare scopeLevel: "platform" | "tenant" | "location";
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Role.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    scopeLevel: {
      type: DataTypes.ENUM("platform", "tenant", "location"),
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "roles",
    sequelize,
    underscored: true, // scopeLevel -> scope_level
    timestamps: true,
    // no deletedAt here - the roles table has no deleted_at column,
    // roles are a fixed lookup set, not something you soft-delete per row
  },
);

export default Role;

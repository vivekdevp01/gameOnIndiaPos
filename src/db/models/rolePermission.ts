import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class RolePermission extends Model<
  InferAttributes<RolePermission>,
  InferCreationAttributes<RolePermission>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare role: string;
  declare permissionKey: string;
  declare createdAt: CreationOptional<Date>;
}

RolePermission.init(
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
    role: { type: DataTypes.STRING(30), allowNull: false },
    permissionKey: { type: DataTypes.STRING(100), allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "role_permissions",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(RolePermission, { foreignKey: "tenantId", onDelete: "CASCADE" });
RolePermission.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "CASCADE",
});

export default RolePermission;

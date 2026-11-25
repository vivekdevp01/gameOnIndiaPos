import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

// Phase 1C - one row = one override for one person: a permission the person
// gets ON TOP of their role ("grant"), or one taken AWAY from it ("deny").
class UserPermission extends Model<
  InferAttributes<UserPermission>,
  InferCreationAttributes<UserPermission>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare userId: string;
  declare permissionKey: string;
  declare effect: "grant" | "deny";
  declare grantedBy: string | null;
  declare createdAt: CreationOptional<Date>;
}

UserPermission.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.UUID, allowNull: false },
    userId: { type: DataTypes.UUID, allowNull: false },
    permissionKey: { type: DataTypes.STRING(100), allowNull: false },
    effect: { type: DataTypes.ENUM("grant", "deny"), allowNull: false },
    grantedBy: { type: DataTypes.UUID, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "user_permissions",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default UserPermission;

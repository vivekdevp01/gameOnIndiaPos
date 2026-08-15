import {
  CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class TenantGstProfile extends Model<
  InferAttributes<TenantGstProfile>,
  InferCreationAttributes<TenantGstProfile>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare label: string;
  declare legalName: string;
  declare gstin: string;
  declare address: string | null;
  declare state: string | null;
  declare isDefault: CreationOptional<boolean>;
  declare status: CreationOptional<"active" | "inactive">;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

TenantGstProfile.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tenantId: { type: DataTypes.UUID, allowNull: false, references: { model: Tenant, key: "id" } },
    label: { type: DataTypes.STRING(100), allowNull: false },
    legalName: { type: DataTypes.STRING(200), allowNull: false },
    gstin: { type: DataTypes.STRING(20), allowNull: false },
    address: { type: DataTypes.TEXT, allowNull: true },
    state: { type: DataTypes.STRING(100), allowNull: true },
    isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    status: { type: DataTypes.ENUM("active", "inactive"), allowNull: false, defaultValue: "active" },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "tenant_gst_profiles", sequelize, underscored: true, timestamps: true },
);

Tenant.hasMany(TenantGstProfile, { foreignKey: "tenantId", onDelete: "RESTRICT" });
TenantGstProfile.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

export default TenantGstProfile;
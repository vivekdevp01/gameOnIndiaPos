import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class CustomerOtpVerification extends Model<
  InferAttributes<CustomerOtpVerification>,
  InferCreationAttributes<CustomerOtpVerification>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare phone: string;
  declare codeHash: string;
  declare attempts: CreationOptional<number>;
  declare verifiedAt: Date | null;
  declare verifiedTokenExpiresAt: Date | null;
  declare expiresAt: Date;
  declare createdAt: CreationOptional<Date>;
}

CustomerOtpVerification.init(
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
    phone: { type: DataTypes.STRING(20), allowNull: false },
    codeHash: { type: DataTypes.STRING(255), allowNull: false },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    verifiedAt: { type: DataTypes.DATE, allowNull: true },
    verifiedTokenExpiresAt: { type: DataTypes.DATE, allowNull: true },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "customer_otp_verifications",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

Tenant.hasMany(CustomerOtpVerification, {
  foreignKey: "tenantId",
  onDelete: "CASCADE",
});
CustomerOtpVerification.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "CASCADE",
});

export default CustomerOtpVerification;

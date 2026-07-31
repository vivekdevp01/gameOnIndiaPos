import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import sequelize from './sequelize';

class Tenant extends Model<
  InferAttributes<Tenant>,
  InferCreationAttributes<Tenant>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare slug: string;
  declare plan: CreationOptional<'trial' | 'basic' | 'pro' | 'enterprise'>;
  declare status: CreationOptional<'active' | 'suspended' | 'cancelled'>;
  declare billingEmail: string | null;
  declare timezone: CreationOptional<string>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Tenant.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: true,
    },
    plan: {
      type: DataTypes.ENUM('trial', 'basic', 'pro', 'enterprise'),
      allowNull: false,
      defaultValue: 'trial',
    },
    status: {
      type: DataTypes.ENUM('active', 'suspended', 'cancelled'),
      allowNull: false,
      defaultValue: 'active',
    },
    billingEmail: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    timezone: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'Asia/Kolkata',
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
    tableName: 'tenants',
    sequelize,
    underscored: true, // billingEmail -> billing_email, createdAt -> created_at
    timestamps: true,
  }
);

export default Tenant;
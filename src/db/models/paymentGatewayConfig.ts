// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class PaymentGatewayConfig extends Model<
//   InferAttributes<PaymentGatewayConfig>,
//   InferCreationAttributes<PaymentGatewayConfig>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare gateway: CreationOptional<"phonepe">;
//   declare environment: CreationOptional<"sandbox" | "production">;
//   declare clientId: string;
//   // Encrypted at the application layer (see payment.service.ts) -
//   // this column NEVER holds a plaintext secret. Named explicitly so
//   // nobody mistakes it for a safe-to-log field.
//   declare clientSecretEncrypted: string;
//   declare clientVersion: CreationOptional<string>;
//   declare merchantId: string;
//   declare isActive: CreationOptional<boolean>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
// }

// PaymentGatewayConfig.init(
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
//     gateway: {
//       type: DataTypes.ENUM("phonepe"),
//       allowNull: false,
//       defaultValue: "phonepe",
//     },
//     environment: {
//       type: DataTypes.ENUM("sandbox", "production"),
//       allowNull: false,
//       defaultValue: "sandbox",
//     },
//     clientId: { type: DataTypes.STRING(255), allowNull: false },
//     clientSecretEncrypted: { type: DataTypes.TEXT, allowNull: false },
//     clientVersion: {
//       type: DataTypes.STRING(20),
//       allowNull: false,
//       defaultValue: "1",
//     },
//     merchantId: { type: DataTypes.STRING(255), allowNull: false },
//     isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
//     createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//     updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
//   },
//   {
//     tableName: "payment_gateway_configs",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(PaymentGatewayConfig, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });
// PaymentGatewayConfig.belongsTo(Tenant, {
//   foreignKey: "tenantId",
//   onDelete: "RESTRICT",
// });

// export default PaymentGatewayConfig;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class PaymentGatewayConfig extends Model<
  InferAttributes<PaymentGatewayConfig>,
  InferCreationAttributes<PaymentGatewayConfig>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare gateway: CreationOptional<"razorpay">;
  declare environment: CreationOptional<"sandbox" | "production">;
  // Razorpay's key_id (e.g. "rzp_test_..." / "rzp_live_...").
  declare clientId: string;
  // Encrypted at the application layer (see payment.service.ts) -
  // this column NEVER holds a plaintext secret. Named explicitly so
  // nobody mistakes it for a safe-to-log field. Razorpay's key_secret.
  declare clientSecretEncrypted: string;
  // Razorpay's SEPARATE webhook signing secret (Dashboard -> Settings
  // -> Webhooks - not the same value as key_secret above). Also
  // encrypted at the application layer.
  declare webhookSecretEncrypted: string | null;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PaymentGatewayConfig.init(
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
    gateway: {
      type: DataTypes.ENUM("razorpay"),
      allowNull: false,
      defaultValue: "razorpay",
    },
    environment: {
      type: DataTypes.ENUM("sandbox", "production"),
      allowNull: false,
      defaultValue: "sandbox",
    },
    clientId: { type: DataTypes.STRING(255), allowNull: false },
    clientSecretEncrypted: { type: DataTypes.TEXT, allowNull: false },
    webhookSecretEncrypted: { type: DataTypes.TEXT, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "payment_gateway_configs",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(PaymentGatewayConfig, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});
PaymentGatewayConfig.belongsTo(Tenant, {
  foreignKey: "tenantId",
  onDelete: "RESTRICT",
});

export default PaymentGatewayConfig;

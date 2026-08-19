// // import {
// //   CreationOptional,
// //   DataTypes,
// //   InferAttributes,
// //   InferCreationAttributes,
// //   Model,
// // } from "sequelize";
// // import sequelize from "./sequelize";
// // import Tenant from "./tenant";

// // class Location extends Model<
// //   InferAttributes<Location>,
// //   InferCreationAttributes<Location>
// // > {
// //   declare id: CreationOptional<string>;
// //   declare tenantId: string;
// //   declare name: string;
// //   declare city: string;
// //   declare address: string | null;
// //   declare status: CreationOptional<"active" | "inactive">;
// //   // NEW - branch-specific receipt settings
// //   declare phone: string | null;
// //   declare gstin: string | null;
// //   declare receiptFooterText: string | null;
// //   declare receiptTermsText: string | null;
// //   declare branchCode: string | null;
// //   declare lastReceiptNumber: CreationOptional<number>;

// //   declare paperWidthMm: CreationOptional<number>;
// //   declare createdAt: CreationOptional<Date>;
// //   declare updatedAt: CreationOptional<Date>;
// //   declare deletedAt: CreationOptional<Date | null>;
// // }

// // Location.init(
// //   {
// //     id: {
// //       type: DataTypes.UUID,
// //       defaultValue: DataTypes.UUIDV4,
// //       primaryKey: true,
// //     },
// //     tenantId: {
// //       type: DataTypes.UUID,
// //       allowNull: false,
// //       references: {
// //         model: Tenant,
// //         key: "id",
// //       },
// //     },
// //     name: {
// //       type: DataTypes.STRING(150),
// //       allowNull: false,
// //     },
// //     city: {
// //       type: DataTypes.STRING(100),
// //       allowNull: false,
// //     },
// //     address: {
// //       type: DataTypes.STRING(255),
// //       allowNull: true,
// //     },
// //     status: {
// //       type: DataTypes.ENUM("active", "inactive"),
// //       allowNull: false,
// //       defaultValue: "active",
// //     },
// //     phone: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     gstin: {
// //       type: DataTypes.STRING(20),
// //       allowNull: true,
// //     },
// //     receiptFooterText: {
// //       type: DataTypes.STRING(200),
// //       allowNull: true,
// //     },
// //     receiptTermsText: {
// //       type: DataTypes.STRING(300),
// //       allowNull: true,
// //     },
// //     branchCode: {
// //       type: DataTypes.STRING(10),
// //       allowNull: true,
// //     },
// //     lastReceiptNumber: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 0,
// //     },
// //     paperWidthMm: {
// //       type: DataTypes.INTEGER,
// //       allowNull: false,
// //       defaultValue: 80,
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
// //     tableName: "locations",
// //     sequelize,
// //     underscored: true,
// //     timestamps: true,
// //   },
// // );

// // Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// // Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// // export default Location;

// import {
//   CreationOptional,
//   DataTypes,
//   InferAttributes,
//   InferCreationAttributes,
//   Model,
// } from "sequelize";
// import sequelize from "./sequelize";
// import Tenant from "./tenant";

// class Location extends Model<
//   InferAttributes<Location>,
//   InferCreationAttributes<Location>
// > {
//   declare id: CreationOptional<string>;
//   declare tenantId: string;
//   declare name: string;
//   declare city: string;
//   declare address: string | null;
//   declare status: CreationOptional<"active" | "inactive">;
//   declare phone: string | null;
//   declare gstin: string | null;
//   declare receiptFooterText: string | null;
//   declare receiptTermsText: string | null;
//   declare branchCode: string | null;
//   declare lastReceiptNumber: CreationOptional<number>;
//   declare paperWidthMm: CreationOptional<number>;
//   // NEW - the minimum single recharge/package amount that flips a
//   // customer to VIP at this branch. Re-evaluated fresh on every
//   // transaction (see card.service.ts / package.service.ts), not a
//   // lifetime total. Store manager (location_admin, own branch only)
//   // and tenant_super_admin can change this via
//   // PATCH /locations/:id/vip-threshold - see location.service.ts.
//   declare vipThreshold: CreationOptional<string>;
//   declare createdAt: CreationOptional<Date>;
//   declare updatedAt: CreationOptional<Date>;
//   declare deletedAt: CreationOptional<Date | null>;
// }

// Location.init(
//   {
//     id: {
//       type: DataTypes.UUID,
//       defaultValue: DataTypes.UUIDV4,
//       primaryKey: true,
//     },
//     tenantId: {
//       type: DataTypes.UUID,
//       allowNull: false,
//       references: {
//         model: Tenant,
//         key: "id",
//       },
//     },
//     name: {
//       type: DataTypes.STRING(150),
//       allowNull: false,
//     },
//     city: {
//       type: DataTypes.STRING(100),
//       allowNull: false,
//     },
//     address: {
//       type: DataTypes.STRING(255),
//       allowNull: true,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       allowNull: false,
//       defaultValue: "active",
//     },
//     phone: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     gstin: {
//       type: DataTypes.STRING(20),
//       allowNull: true,
//     },
//     receiptFooterText: {
//       type: DataTypes.STRING(200),
//       allowNull: true,
//     },
//     receiptTermsText: {
//       type: DataTypes.STRING(300),
//       allowNull: true,
//     },
//     branchCode: {
//       type: DataTypes.STRING(10),
//       allowNull: true,
//     },
//     lastReceiptNumber: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 0,
//     },
//     paperWidthMm: {
//       type: DataTypes.INTEGER,
//       allowNull: false,
//       defaultValue: 80,
//     },
//     vipThreshold: {
//       type: DataTypes.DECIMAL(10, 2),
//       allowNull: false,
//       defaultValue: 10000.0,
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
//     tableName: "locations",
//     sequelize,
//     underscored: true,
//     timestamps: true,
//   },
// );

// Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
// Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

// export default Location;

import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import Tenant from "./tenant";

class Location extends Model<
  InferAttributes<Location>,
  InferCreationAttributes<Location>
> {
  declare id: CreationOptional<string>;
  declare tenantId: string;
  declare name: string;
  declare city: string;
  declare address: string | null;
  declare status: CreationOptional<"active" | "inactive">;
  declare phone: string | null;
  declare gstin: string | null;
  declare receiptFooterText: string | null;
  declare receiptTermsText: string | null;
  declare branchCode: string | null;
  declare lastReceiptNumber: CreationOptional<number>;
  declare paperWidthMm: CreationOptional<number>;
  // NEW - the minimum single recharge/package amount that flips a
  // customer to VIP at this branch. Re-evaluated fresh on every
  // transaction (see card.service.ts / package.service.ts), not a
  // lifetime total. Store manager (location_admin, own branch only)
  // and tenant_super_admin can change this via
  // PATCH /locations/:id/vip-threshold - see location.service.ts.
  declare vipThreshold: CreationOptional<string>;
  // NEW - customer-facing marketing fields, separate on purpose from
  // the operational `status` (active/inactive) above. A branch can be
  // operationally active weeks before its public "open" launch, or
  // listed as "coming_soon" for marketing while still being set up
  // internally - conflating the two would make one field mean two
  // different things depending on who's reading it. Powers the
  // mobile app's Branches screen (customerAuth.service.ts's
  // getBranches()) and is editable via the existing admin-only
  // PATCH /locations/:id, tenant_super_admin only - no new endpoint
  // needed, this just adds fields to what that route already accepts.
  declare imageUrl: string | null;
  declare latitude: string | null;
  declare longitude: string | null;
  declare marketingStatus: CreationOptional<"open" | "coming_soon">;
  declare openingDate: string | null; // DATEONLY comes back as a string
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

Location.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: Tenant,
        key: "id",
      },
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    gstin: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    receiptFooterText: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    receiptTermsText: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    branchCode: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },
    lastReceiptNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    paperWidthMm: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 80,
    },
    vipThreshold: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 10000.0,
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    marketingStatus: {
      type: DataTypes.ENUM("open", "coming_soon"),
      allowNull: false,
      defaultValue: "open",
    },
    openingDate: {
      type: DataTypes.DATEONLY,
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
    tableName: "locations",
    sequelize,
    underscored: true,
    timestamps: true,
  },
);

Tenant.hasMany(Location, { foreignKey: "tenantId", onDelete: "RESTRICT" });
Location.belongsTo(Tenant, { foreignKey: "tenantId", onDelete: "RESTRICT" });

export default Location;

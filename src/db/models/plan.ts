// db/models/plan.ts
//
// Subscription packages the platform admin sells to tenants. Deliberately
// a real table, not a hardcoded array in code - the whole point is that
// a platform admin can add/edit/deactivate packages without a code
// deploy. `id` is a short slug ("starter", "growth", "enterprise") since
// that's what Tenant.plan stores and what the frontend's PLAN_STYLES
// object already keys off of.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
} from "sequelize";
import { Model } from "sequelize";
import sequelize from "./sequelize";

class Plan extends Model<InferAttributes<Plan>, InferCreationAttributes<Plan>> {
  declare id: string; // slug, e.g. "starter" - not auto-generated
  declare label: string;
  declare price: string; // DECIMAL returns as string - never coerce to number for money math
  declare features: string[];
  // NEW - real plan controls, not just a price tag. trialDays: how
  // many free days a new tenant on this plan gets (0 = no trial).
  // maxBranches/maxUsers: null means unlimited - deliberately
  // nullable rather than 0, since a plan usable for 0 branches makes
  // no sense.
  declare trialDays: CreationOptional<number>;
  declare maxBranches: number | null;
  declare maxUsers: number | null;
  // Deactivating (not deleting) a plan is how a platform admin "removes"
  // a package - existing tenants on it keep working, it just stops
  // being offered for new sign-ups.
  declare isActive: CreationOptional<boolean>;
  declare displayOrder: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Plan.init(
  {
    id: {
      type: DataTypes.STRING(50),
      primaryKey: true,
    },
    label: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    features: {
      // NEW - stored as JSON, not a separate table. A plan's feature
      // list changes together as a unit when an admin edits it: no
      // case here needs querying "which plans have feature X"
      // independently, so a join table would add complexity with no
      // real benefit.
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    trialDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    maxBranches: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    maxUsers: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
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
    sequelize,
    modelName: "Plan",
    tableName: "plans",
    timestamps: true,
  },
);

export default Plan;

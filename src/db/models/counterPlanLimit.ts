// src/db/models/counterPlanLimit.ts
//
// Default counter limits of a subscription plan. NULL = unlimited. A company's
// own row in tenant_counter_settings overrides this.
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class CounterPlanLimit extends Model<
  InferAttributes<CounterPlanLimit>,
  InferCreationAttributes<CounterPlanLimit>
> {
  declare planId: string;
  declare maxPerBranch: number | null;
  declare maxTotal: number | null;
  declare updatedBy: string | null;
  declare updatedAt: CreationOptional<Date>;
}

CounterPlanLimit.init(
  {
    planId: { type: DataTypes.STRING(50), primaryKey: true, allowNull: false },
    maxPerBranch: { type: DataTypes.INTEGER, allowNull: true },
    maxTotal: { type: DataTypes.INTEGER, allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true },
    updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "counter_plan_limits",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default CounterPlanLimit;

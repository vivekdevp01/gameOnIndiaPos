import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";
import User from "./user";
import Location from "./location";

class UserLocation extends Model<
  InferAttributes<UserLocation>,
  InferCreationAttributes<UserLocation>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare locationId: string;
  declare createdAt: CreationOptional<Date>;
}

UserLocation.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: User,
        key: "id",
      },
    },
    locationId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: Location,
        key: "id",
      },
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "user_locations",
    sequelize,
    underscored: true, // userId -> user_id, locationId -> location_id
    timestamps: true,
    updatedAt: false, // this table only has created_at, no updated_at column
  },
);

// Direct associations
User.hasMany(UserLocation, { foreignKey: "userId", onDelete: "CASCADE" });
UserLocation.belongsTo(User, { foreignKey: "userId", onDelete: "CASCADE" });

Location.hasMany(UserLocation, {
  foreignKey: "locationId",
  onDelete: "CASCADE",
});
UserLocation.belongsTo(Location, {
  foreignKey: "locationId",
  onDelete: "CASCADE",
});

// Convenience many-to-many so you can do User.getLocations() / Location.getUsers()
// directly, without manually querying user_locations every time.
User.belongsToMany(Location, {
  through: UserLocation,
  foreignKey: "userId",
  otherKey: "locationId",
});
Location.belongsToMany(User, {
  through: UserLocation,
  foreignKey: "locationId",
  otherKey: "userId",
});

export default UserLocation;

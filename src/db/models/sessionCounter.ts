// src/db/models/sessionCounter.ts
//
// Which sign-in session was opened on which counter, so ending a counter can
// end exactly its sessions.
import {
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "./sequelize";

class SessionCounter extends Model<
  InferAttributes<SessionCounter>,
  InferCreationAttributes<SessionCounter>
> {
  declare sessionId: string;
  declare counterId: string;
}

SessionCounter.init(
  {
    sessionId: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    counterId: { type: DataTypes.UUID, allowNull: false },
  },
  {
    tableName: "session_counters",
    sequelize,
    underscored: true,
    timestamps: false,
  },
);

export default SessionCounter;

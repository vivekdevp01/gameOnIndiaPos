import { Sequelize } from "sequelize";
// import { dbConfig } from "../../config/index";
// import { dbConfig } from "../../config/index";
// import {dbConfig} from "../../config/index";

import { dbConfig } from "../../config/index";
const sequelize = new Sequelize({
  dialect: "mysql",
  host: dbConfig.DB_HOST,
  username: dbConfig.DB_USER,
  password: dbConfig.DB_PASSWORD,
  database: dbConfig.DB_NAME,
  // logging: true,
  logging: process.env.NODE_ENV === "production" ? false : console.log,
  pool: {
    max: 50,
    min: 2,
    acquire: 30000,
    idle: 10000,
  },
});

export default sequelize;

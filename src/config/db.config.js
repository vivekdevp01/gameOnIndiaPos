const dotenv = require("dotenv");

dotenv.config();

// One shared config, reused for every environment - Railway sets
// NODE_ENV=production automatically, and sequelize-cli picks whichever
// block matches that exact key. With only a "development" block, a
// production run would find nothing and fail to connect at all.
const dbConfig = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  dialect: "mysql",
};

const config = {
  development: dbConfig,
  test: dbConfig,
  production: dbConfig,
};

module.exports = config;

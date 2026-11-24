// // This file contains all the basic configuration logic for the app server to work
// import dotenv from "dotenv";

// type ServerConfig = {
//   PORT: number;
// };
// type DBConfig = {
//   DB_HOST: string;
//   DB_USER: string;
//   DB_PASSWORD: string;
//   DB_NAME: string;
//   DB_PORT: number;
// };

// function loadEnv() {
//   dotenv.config();
//   console.log(`Environment variables loaded`);
// }

// loadEnv();

// export const serverConfig: ServerConfig = {
//   PORT: Number(process.env.PORT) || 3001,
// };

// export const dbConfig: DBConfig = {
//   DB_HOST: process.env.DB_HOST || "localhost",
//   DB_USER: process.env.DB_USER || "root",
//   DB_PASSWORD: process.env.DB_PASSWORD || "root",
//   DB_NAME: process.env.DB_NAME || "test_db",
//   DB_PORT: Number(process.env.DB_PORT) || 3306,
// };
// This file contains all the basic configuration logic for the app server to work
import dotenv from "dotenv";

type ServerConfig = {
  PORT: number;
};
type DBConfig = {
  DB_HOST: string;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_NAME: string;
  DB_PORT: number;
};

function loadEnv() {
  dotenv.config();
  console.log(`Environment variables loaded`);
}

loadEnv();

export const serverConfig: ServerConfig = {
  PORT: Number(process.env.PORT) || 3001,
};

export const dbConfig: DBConfig = {
  DB_HOST: process.env.DB_HOST || "localhost",
  DB_USER: process.env.DB_USER || "root",
  DB_PASSWORD: process.env.DB_PASSWORD || "root",
  DB_NAME: process.env.DB_NAME || "test_db",
  DB_PORT: Number(process.env.DB_PORT) || 3306,
};

// Phase 1B - one codebase, two servers. "internal" (default, == today's
// behaviour) runs everything incl. the platform console; "client" is the
// external-tenants server, where internal-only routes answer 404.
export type DeploymentMode = "internal" | "client";

export const deploymentConfig: { MODE: DeploymentMode } = {
  MODE: process.env.DEPLOYMENT_MODE === "client" ? "client" : "internal",
};
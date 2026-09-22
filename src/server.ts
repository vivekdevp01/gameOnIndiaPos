// // import "./types/express";
// /// <reference path="./types/express/index.d.ts" />
// import express from "express";
// import { serverConfig } from "./config";
// import cors from "cors";
// import v1Router from "./routers/v1/index.router";
// import v2Router from "./routers/v2/index.router";
// import swaggerUi from "swagger-ui-express";
// import compression from "compression";
// import path from "path";
// import {
//   appErrorHandler,
//   genericErrorHandler,
// } from "./middlewares/error.middleware";
// import logger from "./config/logger.config";
// import helmet from "helmet";
// import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// // import { getMqttClient } from "./devices/mqtt.client";
// import { swaggerSpec } from "./config/swagger.config";
// import { startScheduler } from "./cron/scheduler";
// import healthRouter from "./routers/v1/health.router";
// import filesRouter from "./routers/v1/files.router";
// // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// const app = express();

// app.use(helmet({ contentSecurityPolicy: false }));
// app.use(
//   cors({
//     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
//     credentials: true,
//   }),
// );

// app.use(compression());

// app.use(express.json());

// /**
//  * Registering all the routers and their corresponding routes with out app server object.
//  */

// app.use(attachCorrelationIdMiddleware);
// app.use("/health", healthRouter);
// app.get("/privacy", (req, res) =>
//   res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
// );
// app.get("/delete-account", (req, res) =>
//   res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
// );
// app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// app.use("/api/v1", v1Router);
// app.use("/api/v2", v2Router);
// // app.use("/", readerGatewayRouter);

// /**
//  * Add the error handler middleware
//  */
// app.use("/files", filesRouter);
// app.use(appErrorHandler);
// app.use(genericErrorHandler);

// app.listen(serverConfig.PORT, () => {
//   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
//   logger.info(`Press Ctrl+C to stop the server.`);
//   // await sequelize.authenticate(); // Test the connection to the database
//   logger.info("Database connection has been established successfully.");
//   startScheduler();
//   // getMqttClient();
// });

// import "./types/express";
/// <reference path="./types/express/index.d.ts" />
import express from "express";
import { serverConfig } from "./config";
import cors from "cors";
import v1Router from "./routers/v1/index.router";
import v2Router from "./routers/v2/index.router";
import swaggerUi from "swagger-ui-express";
import compression from "compression";
import path from "path";
import {
  appErrorHandler,
  genericErrorHandler,
} from "./middlewares/error.middleware";
import logger from "./config/logger.config";
import helmet from "helmet";
import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// import { getMqttClient } from "./devices/mqtt.client";
import { swaggerSpec } from "./config/swagger.config";
import { startScheduler } from "./cron/scheduler";
import healthRouter from "./routers/v1/health.router";
import filesRouter from "./routers/v1/files.router";
// import readerGatewayRouter from "./routers/v1/readerGateway.router";
const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
    credentials: true,
  }),
);

app.use(compression());

app.use(express.json());

/**
 * Registering all the routers and their corresponding routes with out app server object.
 */

app.use(attachCorrelationIdMiddleware);
app.use("/health", healthRouter);
app.get("/privacy", (req, res) =>
  res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
);
app.get("/delete-account", (req, res) =>
  res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/v1", v1Router);
app.use("/api/v2", v2Router);
// NEW - served at ROOT /files/..., matching exactly what
// upload.service.ts's buildPublicUrl() generates - not nested under
// /api/v1, and mounted BEFORE the error handlers below (which must
// always stay last).
app.use("/files", filesRouter);
// app.use("/", readerGatewayRouter);

/**
 * Add the error handler middleware
 */
app.use(appErrorHandler);
app.use(genericErrorHandler);

app.listen(serverConfig.PORT, () => {
  logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
  logger.info(`Press Ctrl+C to stop the server.`);
  // await sequelize.authenticate(); // Test the connection to the database
  logger.info("Database connection has been established successfully.");
  startScheduler();
  // getMqttClient();
});

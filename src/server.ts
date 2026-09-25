// // // // import "./types/express";
// // // /// <reference path="./types/express/index.d.ts" />
// // // import express from "express";
// // // import { serverConfig } from "./config";
// // // import cors from "cors";
// // // import v1Router from "./routers/v1/index.router";
// // // import v2Router from "./routers/v2/index.router";
// // // import swaggerUi from "swagger-ui-express";
// // // import compression from "compression";
// // // import path from "path";
// // // import {
// // //   appErrorHandler,
// // //   genericErrorHandler,
// // // } from "./middlewares/error.middleware";
// // // import logger from "./config/logger.config";
// // // import helmet from "helmet";
// // // import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// // // // import { getMqttClient } from "./devices/mqtt.client";
// // // import { swaggerSpec } from "./config/swagger.config";
// // // import { startScheduler } from "./cron/scheduler";
// // // import healthRouter from "./routers/v1/health.router";
// // // import filesRouter from "./routers/v1/files.router";
// // // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // // const app = express();

// // // app.use(helmet({ contentSecurityPolicy: false }));
// // // app.use(
// // //   cors({
// // //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// // //     credentials: true,
// // //   }),
// // // );

// // // app.use(compression());

// // // app.use(express.json());

// // // /**
// // //  * Registering all the routers and their corresponding routes with out app server object.
// // //  */

// // // app.use(attachCorrelationIdMiddleware);
// // // app.use("/health", healthRouter);
// // // app.get("/privacy", (req, res) =>
// // //   res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
// // // );
// // // app.get("/delete-account", (req, res) =>
// // //   res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
// // // );
// // // app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// // // app.use("/api/v1", v1Router);
// // // app.use("/api/v2", v2Router);
// // // // app.use("/", readerGatewayRouter);

// // // /**
// // //  * Add the error handler middleware
// // //  */
// // // app.use("/files", filesRouter);
// // // app.use(appErrorHandler);
// // // app.use(genericErrorHandler);

// // // app.listen(serverConfig.PORT, () => {
// // //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// // //   logger.info(`Press Ctrl+C to stop the server.`);
// // //   // await sequelize.authenticate(); // Test the connection to the database
// // //   logger.info("Database connection has been established successfully.");
// // //   startScheduler();
// // //   // getMqttClient();
// // // });

// // // import "./types/express";
// // /// <reference path="./types/express/index.d.ts" />
// // import express from "express";
// // import { serverConfig } from "./config";
// // import cors from "cors";
// // import v1Router from "./routers/v1/index.router";
// // import v2Router from "./routers/v2/index.router";
// // import swaggerUi from "swagger-ui-express";
// // import compression from "compression";
// // import path from "path";
// // import {
// //   appErrorHandler,
// //   genericErrorHandler,
// // } from "./middlewares/error.middleware";
// // import logger from "./config/logger.config";
// // import helmet from "helmet";
// // import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// // // import { getMqttClient } from "./devices/mqtt.client";
// // import { swaggerSpec } from "./config/swagger.config";
// // import { startScheduler } from "./cron/scheduler";
// // import healthRouter from "./routers/v1/health.router";
// // import filesRouter from "./routers/v1/files.router";
// // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // const app = express();

// // app.use(helmet({ contentSecurityPolicy: false }));
// // app.use(
// //   cors({
// //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// //     credentials: true,
// //   }),
// // );

// // app.use(compression());

// // app.use(express.json());

// // /**
// //  * Registering all the routers and their corresponding routes with out app server object.
// //  */

// // app.use(attachCorrelationIdMiddleware);
// // app.use("/health", healthRouter);
// // app.get("/privacy", (req, res) =>
// //   res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
// // );
// // app.get("/delete-account", (req, res) =>
// //   res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
// // );
// // app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// // app.use("/api/v1", v1Router);
// // app.use("/api/v2", v2Router);
// // // NEW - served at ROOT /files/..., matching exactly what
// // // upload.service.ts's buildPublicUrl() generates - not nested under
// // // /api/v1, and mounted BEFORE the error handlers below (which must
// // // always stay last).
// // app.use("/files", filesRouter);
// // // app.use("/", readerGatewayRouter);

// // /**
// //  * Add the error handler middleware
// //  */
// // app.use(appErrorHandler);
// // app.use(genericErrorHandler);

// // app.listen(serverConfig.PORT, () => {
// //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// //   logger.info(`Press Ctrl+C to stop the server.`);
// //   // await sequelize.authenticate(); // Test the connection to the database
// //   logger.info("Database connection has been established successfully.");
// //   startScheduler();
// //   // getMqttClient();
// // });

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

// // FIXED - the actual bug behind logo/theme images downloading fine
// // per our own server-side logs but still failing on the physical
// // reader. compression() previously applied globally, including to
// // the reader-gateway's binary image/firmware responses (DownloadImg,
// // getUpdateFile) - our own byte-count logging happens BEFORE
// // compression runs, so it always looked correct, but the physical
// // reader is a minimal embedded HTTP client that can't decode a
// // gzip'd response body, so it silently discarded what looked like a
// // corrupt file. This filter skips compression for any response
// // explicitly marked with the "x-no-compression" header (set in
// // readerGateway.controller.ts's downloadImgHandler/
// // getUpdateFileHandler) - every other response still compresses
// // normally.
// app.use(
//   compression({
//     filter: (req, res) => {
//       if (res.getHeader("x-no-compression")) return false;
//       return compression.filter(req, res);
//     },
//   }),
// );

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
// // Served at ROOT /files/..., matching exactly what
// // upload.service.ts's buildPublicUrl() generates - not nested under
// // /api/v1, and mounted BEFORE the error handlers below (which must
// // always stay last).
// app.use("/files", filesRouter);
// // app.use("/", readerGatewayRouter);

// /**
//  * Add the error handler middleware
//  */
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
import * as Sentry from "@sentry/node";

// NEW - MUST be the very first thing that runs, before Express is
// even constructed - Sentry can only capture errors that happen
// AFTER it's initialized. Reads DSN from env (not hardcoded), so it
// never ends up committed to source control. enabled is gated to
// production only, so local dev-server crashes (already visible
// directly in the terminal) don't spam the Sentry dashboard.
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV || "development",
  enabled: process.env.NODE_ENV === "production",
  tracesSampleRate: 0.1,
});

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

// FIXED - the actual bug behind logo/theme images downloading fine
// per our own server-side logs but still failing on the physical
// reader. compression() previously applied globally, including to
// the reader-gateway's binary image/firmware responses (DownloadImg,
// getUpdateFile) - our own byte-count logging happens BEFORE
// compression runs, so it always looked correct, but the physical
// reader is a minimal embedded HTTP client that can't decode a
// gzip'd response body, so it silently discarded what looked like a
// corrupt file. This filter skips compression for any response
// explicitly marked with the "x-no-compression" header (set in
// readerGateway.controller.ts's downloadImgHandler/
// getUpdateFileHandler) - every other response still compresses
// normally.
app.use(
  compression({
    filter: (req, res) => {
      if (res.getHeader("x-no-compression")) return false;
      return compression.filter(req, res);
    },
  }),
);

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

// TEMPORARY - remove this route once Sentry is confirmed working on
// the dashboard. Deliberately throws inside an async handler (the
// most common real-world crash-shape) so this also proves Sentry
// catches errors from async routes, not just synchronous ones.
app.get("/sentry-test", async (req, res) => {
  throw new Error(
    "Sentry test error - safe to remove after confirming this appears on the dashboard",
  );
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/v1", v1Router);
app.use("/api/v2", v2Router);
// Served at ROOT /files/..., matching exactly what
// upload.service.ts's buildPublicUrl() generates - not nested under
// /api/v1, and mounted BEFORE the error handlers below (which must
// always stay last).
app.use("/files", filesRouter);
// app.use("/", readerGatewayRouter);

// NEW - Sentry's own error-capturing middleware. Must be mounted
// AFTER every route (so it sees errors from all of them) but BEFORE
// appErrorHandler/genericErrorHandler below - it reports the error
// to Sentry, then calls next(err) automatically so the existing
// handlers still run exactly as before and still send the actual
// HTTP response. shouldHandleError skips expected 4xx errors
// (validation failures, "not found", etc. - anything with a
// statusCode under 500 set by an AppError subclass) so Sentry only
// fills up with genuine unexpected bugs, not routine "user typed a
// bad email" validation noise.
Sentry.setupExpressErrorHandler(app, {
  shouldHandleError(error: any) {
    if (typeof error?.statusCode === "number" && error.statusCode < 500) {
      return false;
    }
    return true;
  },
});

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

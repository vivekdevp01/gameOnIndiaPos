// // // // // // import "./types/express";
// // // // // /// <reference path="./types/express/index.d.ts" />
// // // // // import express from "express";
// // // // // import { serverConfig } from "./config";
// // // // // import cors from "cors";
// // // // // import v1Router from "./routers/v1/index.router";
// // // // // import v2Router from "./routers/v2/index.router";
// // // // // import swaggerUi from "swagger-ui-express";
// // // // // import compression from "compression";
// // // // // import path from "path";
// // // // // import {
// // // // //   appErrorHandler,
// // // // //   genericErrorHandler,
// // // // // } from "./middlewares/error.middleware";
// // // // // import logger from "./config/logger.config";
// // // // // import helmet from "helmet";
// // // // // import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// // // // // // import { getMqttClient } from "./devices/mqtt.client";
// // // // // import { swaggerSpec } from "./config/swagger.config";
// // // // // import { startScheduler } from "./cron/scheduler";
// // // // // import healthRouter from "./routers/v1/health.router";
// // // // // import filesRouter from "./routers/v1/files.router";
// // // // // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // // // // const app = express();

// // // // // app.use(helmet({ contentSecurityPolicy: false }));
// // // // // app.use(
// // // // //   cors({
// // // // //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// // // // //     credentials: true,
// // // // //   }),
// // // // // );

// // // // // app.use(compression());

// // // // // app.use(express.json());

// // // // // /**
// // // // //  * Registering all the routers and their corresponding routes with out app server object.
// // // // //  */

// // // // // app.use(attachCorrelationIdMiddleware);
// // // // // app.use("/health", healthRouter);
// // // // // app.get("/privacy", (req, res) =>
// // // // //   res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
// // // // // );
// // // // // app.get("/delete-account", (req, res) =>
// // // // //   res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
// // // // // );
// // // // // app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// // // // // app.use("/api/v1", v1Router);
// // // // // app.use("/api/v2", v2Router);
// // // // // // app.use("/", readerGatewayRouter);

// // // // // /**
// // // // //  * Add the error handler middleware
// // // // //  */
// // // // // app.use("/files", filesRouter);
// // // // // app.use(appErrorHandler);
// // // // // app.use(genericErrorHandler);

// // // // // app.listen(serverConfig.PORT, () => {
// // // // //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// // // // //   logger.info(`Press Ctrl+C to stop the server.`);
// // // // //   // await sequelize.authenticate(); // Test the connection to the database
// // // // //   logger.info("Database connection has been established successfully.");
// // // // //   startScheduler();
// // // // //   // getMqttClient();
// // // // // });

// // // // // import "./types/express";
// // // // /// <reference path="./types/express/index.d.ts" />
// // // // import express from "express";
// // // // import { serverConfig } from "./config";
// // // // import cors from "cors";
// // // // import v1Router from "./routers/v1/index.router";
// // // // import v2Router from "./routers/v2/index.router";
// // // // import swaggerUi from "swagger-ui-express";
// // // // import compression from "compression";
// // // // import path from "path";
// // // // import {
// // // //   appErrorHandler,
// // // //   genericErrorHandler,
// // // // } from "./middlewares/error.middleware";
// // // // import logger from "./config/logger.config";
// // // // import helmet from "helmet";
// // // // import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// // // // // import { getMqttClient } from "./devices/mqtt.client";
// // // // import { swaggerSpec } from "./config/swagger.config";
// // // // import { startScheduler } from "./cron/scheduler";
// // // // import healthRouter from "./routers/v1/health.router";
// // // // import filesRouter from "./routers/v1/files.router";
// // // // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // // // const app = express();

// // // // app.use(helmet({ contentSecurityPolicy: false }));
// // // // app.use(
// // // //   cors({
// // // //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// // // //     credentials: true,
// // // //   }),
// // // // );

// // // // app.use(compression());

// // // // app.use(express.json());

// // // // /**
// // // //  * Registering all the routers and their corresponding routes with out app server object.
// // // //  */

// // // // app.use(attachCorrelationIdMiddleware);
// // // // app.use("/health", healthRouter);
// // // // app.get("/privacy", (req, res) =>
// // // //   res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
// // // // );
// // // // app.get("/delete-account", (req, res) =>
// // // //   res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
// // // // );
// // // // app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// // // // app.use("/api/v1", v1Router);
// // // // app.use("/api/v2", v2Router);
// // // // // NEW - served at ROOT /files/..., matching exactly what
// // // // // upload.service.ts's buildPublicUrl() generates - not nested under
// // // // // /api/v1, and mounted BEFORE the error handlers below (which must
// // // // // always stay last).
// // // // app.use("/files", filesRouter);
// // // // // app.use("/", readerGatewayRouter);

// // // // /**
// // // //  * Add the error handler middleware
// // // //  */
// // // // app.use(appErrorHandler);
// // // // app.use(genericErrorHandler);

// // // // app.listen(serverConfig.PORT, () => {
// // // //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// // // //   logger.info(`Press Ctrl+C to stop the server.`);
// // // //   // await sequelize.authenticate(); // Test the connection to the database
// // // //   logger.info("Database connection has been established successfully.");
// // // //   startScheduler();
// // // //   // getMqttClient();
// // // // });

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

// // // // FIXED - the actual bug behind logo/theme images downloading fine
// // // // per our own server-side logs but still failing on the physical
// // // // reader. compression() previously applied globally, including to
// // // // the reader-gateway's binary image/firmware responses (DownloadImg,
// // // // getUpdateFile) - our own byte-count logging happens BEFORE
// // // // compression runs, so it always looked correct, but the physical
// // // // reader is a minimal embedded HTTP client that can't decode a
// // // // gzip'd response body, so it silently discarded what looked like a
// // // // corrupt file. This filter skips compression for any response
// // // // explicitly marked with the "x-no-compression" header (set in
// // // // readerGateway.controller.ts's downloadImgHandler/
// // // // getUpdateFileHandler) - every other response still compresses
// // // // normally.
// // // app.use(
// // //   compression({
// // //     filter: (req, res) => {
// // //       if (res.getHeader("x-no-compression")) return false;
// // //       return compression.filter(req, res);
// // //     },
// // //   }),
// // // );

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
// // // // Served at ROOT /files/..., matching exactly what
// // // // upload.service.ts's buildPublicUrl() generates - not nested under
// // // // /api/v1, and mounted BEFORE the error handlers below (which must
// // // // always stay last).
// // // app.use("/files", filesRouter);
// // // // app.use("/", readerGatewayRouter);

// // // /**
// // //  * Add the error handler middleware
// // //  */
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
// // import * as Sentry from "@sentry/node";

// // // NEW - MUST be the very first thing that runs, before Express is
// // // even constructed - Sentry can only capture errors that happen
// // // AFTER it's initialized. Reads DSN from env (not hardcoded), so it
// // // never ends up committed to source control. enabled is gated to
// // // production only, so local dev-server crashes (already visible
// // // directly in the terminal) don't spam the Sentry dashboard.
// // Sentry.init({
// //   dsn: process.env.SENTRY_DSN,
// //   environment: process.env.NODE_ENV || "development",
// //   enabled: process.env.NODE_ENV === "production",
// //   tracesSampleRate: 0.1,
// // });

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

// // // FIXED - the actual bug behind logo/theme images downloading fine
// // // per our own server-side logs but still failing on the physical
// // // reader. compression() previously applied globally, including to
// // // the reader-gateway's binary image/firmware responses (DownloadImg,
// // // getUpdateFile) - our own byte-count logging happens BEFORE
// // // compression runs, so it always looked correct, but the physical
// // // reader is a minimal embedded HTTP client that can't decode a
// // // gzip'd response body, so it silently discarded what looked like a
// // // corrupt file. This filter skips compression for any response
// // // explicitly marked with the "x-no-compression" header (set in
// // // readerGateway.controller.ts's downloadImgHandler/
// // // getUpdateFileHandler) - every other response still compresses
// // // normally.
// // app.use(
// //   compression({
// //     filter: (req, res) => {
// //       if (res.getHeader("x-no-compression")) return false;
// //       return compression.filter(req, res);
// //     },
// //   }),
// // );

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

// // // TEMPORARY - remove this route once Sentry is confirmed working on
// // // the dashboard. Deliberately throws inside an async handler (the
// // // most common real-world crash-shape) so this also proves Sentry
// // // catches errors from async routes, not just synchronous ones.
// // app.get("/sentry-test", async (req, res) => {
// //   throw new Error(
// //     "Sentry test error - safe to remove after confirming this appears on the dashboard",
// //   );
// // });

// // app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// // app.use("/api/v1", v1Router);
// // app.use("/api/v2", v2Router);
// // // Served at ROOT /files/..., matching exactly what
// // // upload.service.ts's buildPublicUrl() generates - not nested under
// // // /api/v1, and mounted BEFORE the error handlers below (which must
// // // always stay last).
// // app.use("/files", filesRouter);
// // // app.use("/", readerGatewayRouter);

// // // NEW - Sentry's own error-capturing middleware. Must be mounted
// // // AFTER every route (so it sees errors from all of them) but BEFORE
// // // appErrorHandler/genericErrorHandler below - it reports the error
// // // to Sentry, then calls next(err) automatically so the existing
// // // handlers still run exactly as before and still send the actual
// // // HTTP response. shouldHandleError skips expected 4xx errors
// // // (validation failures, "not found", etc. - anything with a
// // // statusCode under 500 set by an AppError subclass) so Sentry only
// // // fills up with genuine unexpected bugs, not routine "user typed a
// // // bad email" validation noise.
// // Sentry.setupExpressErrorHandler(app, {
// //   shouldHandleError(error: any) {
// //     if (typeof error?.statusCode === "number" && error.statusCode < 500) {
// //       return false;
// //     }
// //     return true;
// //   },
// // });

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
// import * as Sentry from "@sentry/node";

// Sentry.init({
//   dsn: process.env.SENTRY_DSN,
//   environment: process.env.NODE_ENV || "development",
//   enabled: process.env.NODE_ENV === "production",
//   tracesSampleRate: 0.1,
// });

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
// import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// const app = express();

// app.use(helmet({ contentSecurityPolicy: false }));
// app.use(
//   cors({
//     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
//     credentials: true,
//   }),
// );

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
// app.use("/files", filesRouter);
// // app.use("/", readerGatewayRouter);

// Sentry.setupExpressErrorHandler(app, {
//   shouldHandleError(error: any) {
//     if (typeof error?.statusCode === "number" && error.statusCode < 500) {
//       return false;
//     }
//     return true;
//   },
// });

// /**
//  * Add the error handler middleware
//  */
// app.use(appErrorHandler);
// app.use(genericErrorHandler);

// // FIXED - was a bare app.listen() with no return value captured.
// // Railway sends SIGTERM to the process on every deploy/restart -
// // without handling it, Node kills the process IMMEDIATELY, cutting
// // off any request that happens to be mid-flight at that exact
// // moment (e.g. a CONFIRM_PLAY deducting a wallet balance, or an EOD
// // email being sent). Capturing the http.Server instance that
// // app.listen() returns lets us call .close() on it below, which
// // stops accepting brand-new connections but lets already-in-progress
// // requests finish naturally before the process actually exits.
// const server = app.listen(serverConfig.PORT, () => {
//   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
//   logger.info(`Press Ctrl+C to stop the server.`);
//   logger.info("Database connection has been established successfully.");
//   startScheduler();
//   registerCashDrawerHooks();
//   // getMqttClient();
// });

// // NEW - graceful shutdown. Railway (and most container platforms)
// // send SIGTERM as the "please stop soon" signal before eventually
// // force-killing the process - this listens for it and shuts down
// // cleanly instead of dying instantly:
// //   1. server.close() stops Express from accepting NEW connections,
// //      but does NOT kill requests already in progress - those run
// //      to completion and send their normal response.
// //   2. Once every in-flight request has finished, close()'s own
// //      callback fires and we exit(0) - a clean, intentional exit.
// //   3. The 10-second setTimeout is a safety net ONLY - if something
// //      is somehow still hanging (a stuck DB query, etc.) past 10s,
// //      force-exit rather than let Railway's own hard-kill timeout be
// //      the only thing that ever stops the process.
// // SIGINT is the same signal Ctrl+C sends locally, handled identically
// // so local dev shuts down the same clean way.
// function gracefulShutdown(signal: string) {
//   logger.info(`${signal} received - shutting down gracefully`);

//   server.close(() => {
//     logger.info("All connections closed - exiting");
//     process.exit(0);
//   });

//   setTimeout(() => {
//     logger.warn("Forced shutdown - some connections did not close in time");
//     process.exit(1);
//   }, 10_000).unref();
// }

// process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
// process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// // // // // import "./types/express";
// // // // /// <reference path="./types/express/index.d.ts" />
// // // // import express from "express";
// // // // import { serverConfig } from "./config";
// // // // import cors from "cors";
// // // // import v1Router from "./routers/v1/index.router";
// // // // import v2Router from "./routers/v2/index.router";
// // // // import swaggerUi from "swagger-ui-express";
// // // // import compression from "compression";
// // // // import path from "path";
// // // // import {
// // // //   appErrorHandler,
// // // //   genericErrorHandler,
// // // // } from "./middlewares/error.middleware";
// // // // import logger from "./config/logger.config";
// // // // import helmet from "helmet";
// // // // import { attachCorrelationIdMiddleware } from "./middlewares/correlation.middleware";
// // // // // import { getMqttClient } from "./devices/mqtt.client";
// // // // import { swaggerSpec } from "./config/swagger.config";
// // // // import { startScheduler } from "./cron/scheduler";
// // // // import healthRouter from "./routers/v1/health.router";
// // // // import filesRouter from "./routers/v1/files.router";
// // // // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // // // const app = express();

// // // // app.use(helmet({ contentSecurityPolicy: false }));
// // // // app.use(
// // // //   cors({
// // // //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// // // //     credentials: true,
// // // //   }),
// // // // );

// // // // app.use(compression());

// // // // app.use(express.json());

// // // // /**
// // // //  * Registering all the routers and their corresponding routes with out app server object.
// // // //  */

// // // // app.use(attachCorrelationIdMiddleware);
// // // // app.use("/health", healthRouter);
// // // // app.get("/privacy", (req, res) =>
// // // //   res.sendFile(path.join(__dirname, "..", "public", "privacy.html")),
// // // // );
// // // // app.get("/delete-account", (req, res) =>
// // // //   res.sendFile(path.join(__dirname, "..", "public", "delete-account.html")),
// // // // );
// // // // app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// // // // app.use("/api/v1", v1Router);
// // // // app.use("/api/v2", v2Router);
// // // // // app.use("/", readerGatewayRouter);

// // // // /**
// // // //  * Add the error handler middleware
// // // //  */
// // // // app.use("/files", filesRouter);
// // // // app.use(appErrorHandler);
// // // // app.use(genericErrorHandler);

// // // // app.listen(serverConfig.PORT, () => {
// // // //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// // // //   logger.info(`Press Ctrl+C to stop the server.`);
// // // //   // await sequelize.authenticate(); // Test the connection to the database
// // // //   logger.info("Database connection has been established successfully.");
// // // //   startScheduler();
// // // //   // getMqttClient();
// // // // });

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
// // // // NEW - served at ROOT /files/..., matching exactly what
// // // // upload.service.ts's buildPublicUrl() generates - not nested under
// // // // /api/v1, and mounted BEFORE the error handlers below (which must
// // // // always stay last).
// // // app.use("/files", filesRouter);
// // // // app.use("/", readerGatewayRouter);

// // // /**
// // //  * Add the error handler middleware
// // //  */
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

// // // FIXED - the actual bug behind logo/theme images downloading fine
// // // per our own server-side logs but still failing on the physical
// // // reader. compression() previously applied globally, including to
// // // the reader-gateway's binary image/firmware responses (DownloadImg,
// // // getUpdateFile) - our own byte-count logging happens BEFORE
// // // compression runs, so it always looked correct, but the physical
// // // reader is a minimal embedded HTTP client that can't decode a
// // // gzip'd response body, so it silently discarded what looked like a
// // // corrupt file. This filter skips compression for any response
// // // explicitly marked with the "x-no-compression" header (set in
// // // readerGateway.controller.ts's downloadImgHandler/
// // // getUpdateFileHandler) - every other response still compresses
// // // normally.
// // app.use(
// //   compression({
// //     filter: (req, res) => {
// //       if (res.getHeader("x-no-compression")) return false;
// //       return compression.filter(req, res);
// //     },
// //   }),
// // );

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
// // // Served at ROOT /files/..., matching exactly what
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
// import * as Sentry from "@sentry/node";

// // NEW - MUST be the very first thing that runs, before Express is
// // even constructed - Sentry can only capture errors that happen
// // AFTER it's initialized. Reads DSN from env (not hardcoded), so it
// // never ends up committed to source control. enabled is gated to
// // production only, so local dev-server crashes (already visible
// // directly in the terminal) don't spam the Sentry dashboard.
// Sentry.init({
//   dsn: process.env.SENTRY_DSN,
//   environment: process.env.NODE_ENV || "development",
//   enabled: process.env.NODE_ENV === "production",
//   tracesSampleRate: 0.1,
// });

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

// // TEMPORARY - remove this route once Sentry is confirmed working on
// // the dashboard. Deliberately throws inside an async handler (the
// // most common real-world crash-shape) so this also proves Sentry
// // catches errors from async routes, not just synchronous ones.
// app.get("/sentry-test", async (req, res) => {
//   throw new Error(
//     "Sentry test error - safe to remove after confirming this appears on the dashboard",
//   );
// });

// app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// app.use("/api/v1", v1Router);
// app.use("/api/v2", v2Router);
// // Served at ROOT /files/..., matching exactly what
// // upload.service.ts's buildPublicUrl() generates - not nested under
// // /api/v1, and mounted BEFORE the error handlers below (which must
// // always stay last).
// app.use("/files", filesRouter);
// // app.use("/", readerGatewayRouter);

// // NEW - Sentry's own error-capturing middleware. Must be mounted
// // AFTER every route (so it sees errors from all of them) but BEFORE
// // appErrorHandler/genericErrorHandler below - it reports the error
// // to Sentry, then calls next(err) automatically so the existing
// // handlers still run exactly as before and still send the actual
// // HTTP response. shouldHandleError skips expected 4xx errors
// // (validation failures, "not found", etc. - anything with a
// // statusCode under 500 set by an AppError subclass) so Sentry only
// // fills up with genuine unexpected bugs, not routine "user typed a
// // bad email" validation noise.
// Sentry.setupExpressErrorHandler(app, {
//   shouldHandleError(error: any) {
//     if (typeof error?.statusCode === "number" && error.statusCode < 500) {
//       return false;
//     }
//     return true;
//   },
// });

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
import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// import readerGatewayRouter from "./routers/v1/readerGateway.router";
const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
    credentials: true,
  }),
);

app.use(
  compression({
    filter: (req, res) => {
      if (res.getHeader("x-no-compression")) return false;
      return compression.filter(req, res);
    },
  }),
);

// NEW - Razorpay's webhook signature is an HMAC computed over the
// RAW request bytes, not the parsed-then-reserialized JSON (see
// verifyRazorpayWebhookSignature in payment.service.ts for exactly
// why that distinction matters). express.json() below would consume
// the request stream and hand the route a plain parsed object with
// no way to get the original bytes back - so THIS ONE PATH must be
// routed through express.raw() instead, and never touch express.json()
// at all. Every other route is completely unaffected: this only
// intercepts the exact webhook URL, matched BEFORE the app-wide
// express.json() below ever runs for it.
app.use(
  "/api/v1/payments/razorpay/webhook",
  express.raw({ type: "application/json" }),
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

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/v1", v1Router);
app.use("/api/v2", v2Router);
app.use("/files", filesRouter);
// app.use("/", readerGatewayRouter);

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

// FIXED - was a bare app.listen() with no return value captured.
// Railway sends SIGTERM to the process on every deploy/restart -
// without handling it, Node kills the process IMMEDIATELY, cutting
// off any request that happens to be mid-flight at that exact
// moment (e.g. a CONFIRM_PLAY deducting a wallet balance, or an EOD
// email being sent). Capturing the http.Server instance that
// app.listen() returns lets us call .close() on it below, which
// stops accepting brand-new connections but lets already-in-progress
// requests finish naturally before the process actually exits.
const server = app.listen(serverConfig.PORT, () => {
  logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
  logger.info(`Press Ctrl+C to stop the server.`);
  logger.info("Database connection has been established successfully.");
  startScheduler();
  registerCashDrawerHooks();
  // getMqttClient();
});

// NEW - graceful shutdown. Railway (and most container platforms)
// send SIGTERM as the "please stop soon" signal before eventually
// force-killing the process - this listens for it and shuts down
// cleanly instead of dying instantly:
//   1. server.close() stops Express from accepting NEW connections,
//      but does NOT kill requests already in progress - those run
//      to completion and send their normal response.
//   2. Once every in-flight request has finished, close()'s own
//      callback fires and we exit(0) - a clean, intentional exit.
//   3. The 10-second setTimeout is a safety net ONLY - if something
//      is somehow still hanging (a stuck DB query, etc.) past 10s,
//      force-exit rather than let Railway's own hard-kill timeout be
//      the only thing that ever stops the process.
// SIGINT is the same signal Ctrl+C sends locally, handled identically
// so local dev shuts down the same clean way.
function gracefulShutdown(signal: string) {
  logger.info(`${signal} received - shutting down gracefully`);

  server.close(() => {
    logger.info("All connections closed - exiting");
    process.exit(0);
  });

  setTimeout(() => {
    logger.warn("Forced shutdown - some connections did not close in time");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

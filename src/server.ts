// // // // import "./types/express";
// // // /// <reference path="./types/express/index.d.ts" />
// // // import * as Sentry from "@sentry/node";

// // // Sentry.init({
// // //   dsn: process.env.SENTRY_DSN,
// // //   environment: process.env.NODE_ENV || "development",
// // //   enabled: process.env.NODE_ENV === "production",
// // //   tracesSampleRate: 0.1,
// // // });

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
// // // import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// // // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // // const app = express();

// // // app.use(helmet({ contentSecurityPolicy: false }));
// // // app.use(
// // //   cors({
// // //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// // //     credentials: true,
// // //   }),
// // // );

// // // app.use(
// // //   compression({
// // //     filter: (req, res) => {
// // //       if (res.getHeader("x-no-compression")) return false;
// // //       return compression.filter(req, res);
// // //     },
// // //   }),
// // // );

// // // // NEW - Razorpay's webhook signature is an HMAC computed over the
// // // // RAW request bytes, not the parsed-then-reserialized JSON (see
// // // // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // // // why that distinction matters). express.json() below would consume
// // // // the request stream and hand the route a plain parsed object with
// // // // no way to get the original bytes back - so THIS ONE PATH must be
// // // // routed through express.raw() instead, and never touch express.json()
// // // // at all. Every other route is completely unaffected: this only
// // // // intercepts the exact webhook URL, matched BEFORE the app-wide
// // // // express.json() below ever runs for it.
// // // app.use(
// // //   "/api/v1/payments/razorpay/webhook",
// // //   express.raw({ type: "application/json" }),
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
// // // app.use("/files", filesRouter);
// // // // app.use("/", readerGatewayRouter);

// // // Sentry.setupExpressErrorHandler(app, {
// // //   shouldHandleError(error: any) {
// // //     if (typeof error?.statusCode === "number" && error.statusCode < 500) {
// // //       return false;
// // //     }
// // //     return true;
// // //   },
// // // });

// // // /**
// // //  * Add the error handler middleware
// // //  */
// // // app.use(appErrorHandler);
// // // app.use(genericErrorHandler);

// // // // FIXED - was a bare app.listen() with no return value captured.
// // // // Railway sends SIGTERM to the process on every deploy/restart -
// // // // without handling it, Node kills the process IMMEDIATELY, cutting
// // // // off any request that happens to be mid-flight at that exact
// // // // moment (e.g. a CONFIRM_PLAY deducting a wallet balance, or an EOD
// // // // email being sent). Capturing the http.Server instance that
// // // // app.listen() returns lets us call .close() on it below, which
// // // // stops accepting brand-new connections but lets already-in-progress
// // // // requests finish naturally before the process actually exits.
// // // const server = app.listen(serverConfig.PORT, () => {
// // //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// // //   logger.info(`Press Ctrl+C to stop the server.`);
// // //   logger.info("Database connection has been established successfully.");
// // //   startScheduler();
// // //   registerCashDrawerHooks();
// // //   // getMqttClient();
// // // });

// // // // NEW - graceful shutdown. Railway (and most container platforms)
// // // // send SIGTERM as the "please stop soon" signal before eventually
// // // // force-killing the process - this listens for it and shuts down
// // // // cleanly instead of dying instantly:
// // // //   1. server.close() stops Express from accepting NEW connections,
// // // //      but does NOT kill requests already in progress - those run
// // // //      to completion and send their normal response.
// // // //   2. Once every in-flight request has finished, close()'s own
// // // //      callback fires and we exit(0) - a clean, intentional exit.
// // // //   3. The 10-second setTimeout is a safety net ONLY - if something
// // // //      is somehow still hanging (a stuck DB query, etc.) past 10s,
// // // //      force-exit rather than let Railway's own hard-kill timeout be
// // // //      the only thing that ever stops the process.
// // // // SIGINT is the same signal Ctrl+C sends locally, handled identically
// // // // so local dev shuts down the same clean way.
// // // function gracefulShutdown(signal: string) {
// // //   logger.info(`${signal} received - shutting down gracefully`);

// // //   server.close(() => {
// // //     logger.info("All connections closed - exiting");
// // //     process.exit(0);
// // //   });

// // //   setTimeout(() => {
// // //     logger.warn("Forced shutdown - some connections did not close in time");
// // //     process.exit(1);
// // //   }, 10_000).unref();
// // // }

// // // process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
// // // process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// // // import "./types/express";
// // /// <reference path="./types/express/index.d.ts" />
// // import * as Sentry from "@sentry/node";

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
// // import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // const app = express();

// // // NEW - Railway sits in front of this server as a proxy. Without this,
// // // req.ip is always the proxy's address, so every reader request that has no
// // // deviceId in its body (GET_TIME, DownloadImg, getUpdateFile) is counted
// // // against ONE shared rate-limit bucket. "1" = trust exactly one proxy hop.
// // app.set("trust proxy", 1);

// // app.use(helmet({ contentSecurityPolicy: false }));
// // app.use(
// //   cors({
// //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// //     credentials: true,
// //   }),
// // );

// // app.use(
// //   compression({
// //     filter: (req, res) => {
// //       if (res.getHeader("x-no-compression")) return false;
// //       return compression.filter(req, res);
// //     },
// //   }),
// // );

// // // NEW - Razorpay's webhook signature is an HMAC computed over the
// // // RAW request bytes, not the parsed-then-reserialized JSON (see
// // // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // // why that distinction matters). express.json() below would consume
// // // the request stream and hand the route a plain parsed object with
// // // no way to get the original bytes back - so THIS ONE PATH must be
// // // routed through express.raw() instead, and never touch express.json()
// // // at all. Every other route is completely unaffected: this only
// // // intercepts the exact webhook URL, matched BEFORE the app-wide
// // // express.json() below ever runs for it.
// // app.use(
// //   "/api/v1/payments/razorpay/webhook",
// //   express.raw({ type: "application/json" }),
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
// // app.use("/files", filesRouter);
// // // app.use("/", readerGatewayRouter);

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

// // // FIXED - was a bare app.listen() with no return value captured.
// // // Railway sends SIGTERM to the process on every deploy/restart -
// // // without handling it, Node kills the process IMMEDIATELY, cutting
// // // off any request that happens to be mid-flight at that exact
// // // moment (e.g. a CONFIRM_PLAY deducting a wallet balance, or an EOD
// // // email being sent). Capturing the http.Server instance that
// // // app.listen() returns lets us call .close() on it below, which
// // // stops accepting brand-new connections but lets already-in-progress
// // // requests finish naturally before the process actually exits.
// // const server = app.listen(serverConfig.PORT, () => {
// //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// //   logger.info(`Press Ctrl+C to stop the server.`);
// //   logger.info("Database connection has been established successfully.");
// //   startScheduler();
// //   registerCashDrawerHooks();
// //   // getMqttClient();
// // });

// // // NEW - graceful shutdown. Railway (and most container platforms)
// // // send SIGTERM as the "please stop soon" signal before eventually
// // // force-killing the process - this listens for it and shuts down
// // // cleanly instead of dying instantly:
// // //   1. server.close() stops Express from accepting NEW connections,
// // //      but does NOT kill requests already in progress - those run
// // //      to completion and send their normal response.
// // //   2. Once every in-flight request has finished, close()'s own
// // //      callback fires and we exit(0) - a clean, intentional exit.
// // //   3. The 10-second setTimeout is a safety net ONLY - if something
// // //      is somehow still hanging (a stuck DB query, etc.) past 10s,
// // //      force-exit rather than let Railway's own hard-kill timeout be
// // //      the only thing that ever stops the process.
// // // SIGINT is the same signal Ctrl+C sends locally, handled identically
// // // so local dev shuts down the same clean way.
// // // NEW - keep connections open longer than Railway's proxy keeps them, so a
// // // reader that re-uses its TLS connection is not dropped between two calls
// // // (a dropped connection forces a fresh TLS handshake = extra delay on every call).
// // server.keepAliveTimeout = 65_000;
// // server.headersTimeout = 66_000;

// // function gracefulShutdown(signal: string) {
// //   logger.info(`${signal} received - shutting down gracefully`);

// //   server.close(() => {
// //     logger.info("All connections closed - exiting");
// //     process.exit(0);
// //   });

// //   setTimeout(() => {
// //     logger.warn("Forced shutdown - some connections did not close in time");
// //     process.exit(1);
// //   }, 10_000).unref();
// // }

// // process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
// // process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// // // import "./types/express";
// // /// <reference path="./types/express/index.d.ts" />
// // import * as Sentry from "@sentry/node";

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
// // import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // const app = express();

// // app.use(helmet({ contentSecurityPolicy: false }));
// // app.use(
// //   cors({
// //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// //     credentials: true,
// //   }),
// // );

// // app.use(
// //   compression({
// //     filter: (req, res) => {
// //       if (res.getHeader("x-no-compression")) return false;
// //       return compression.filter(req, res);
// //     },
// //   }),
// // );

// // // NEW - Razorpay's webhook signature is an HMAC computed over the
// // // RAW request bytes, not the parsed-then-reserialized JSON (see
// // // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // // why that distinction matters). express.json() below would consume
// // // the request stream and hand the route a plain parsed object with
// // // no way to get the original bytes back - so THIS ONE PATH must be
// // // routed through express.raw() instead, and never touch express.json()
// // // at all. Every other route is completely unaffected: this only
// // // intercepts the exact webhook URL, matched BEFORE the app-wide
// // // express.json() below ever runs for it.
// // app.use(
// //   "/api/v1/payments/razorpay/webhook",
// //   express.raw({ type: "application/json" }),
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
// // app.use("/files", filesRouter);
// // // app.use("/", readerGatewayRouter);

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

// // // FIXED - was a bare app.listen() with no return value captured.
// // // Railway sends SIGTERM to the process on every deploy/restart -
// // // without handling it, Node kills the process IMMEDIATELY, cutting
// // // off any request that happens to be mid-flight at that exact
// // // moment (e.g. a CONFIRM_PLAY deducting a wallet balance, or an EOD
// // // email being sent). Capturing the http.Server instance that
// // // app.listen() returns lets us call .close() on it below, which
// // // stops accepting brand-new connections but lets already-in-progress
// // // requests finish naturally before the process actually exits.
// // const server = app.listen(serverConfig.PORT, () => {
// //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// //   logger.info(`Press Ctrl+C to stop the server.`);
// //   logger.info("Database connection has been established successfully.");
// //   startScheduler();
// //   registerCashDrawerHooks();
// //   // getMqttClient();
// // });

// // // NEW - graceful shutdown. Railway (and most container platforms)
// // // send SIGTERM as the "please stop soon" signal before eventually
// // // force-killing the process - this listens for it and shuts down
// // // cleanly instead of dying instantly:
// // //   1. server.close() stops Express from accepting NEW connections,
// // //      but does NOT kill requests already in progress - those run
// // //      to completion and send their normal response.
// // //   2. Once every in-flight request has finished, close()'s own
// // //      callback fires and we exit(0) - a clean, intentional exit.
// // //   3. The 10-second setTimeout is a safety net ONLY - if something
// // //      is somehow still hanging (a stuck DB query, etc.) past 10s,
// // //      force-exit rather than let Railway's own hard-kill timeout be
// // //      the only thing that ever stops the process.
// // // SIGINT is the same signal Ctrl+C sends locally, handled identically
// // // so local dev shuts down the same clean way.
// // function gracefulShutdown(signal: string) {
// //   logger.info(`${signal} received - shutting down gracefully`);

// //   server.close(() => {
// //     logger.info("All connections closed - exiting");
// //     process.exit(0);
// //   });

// //   setTimeout(() => {
// //     logger.warn("Forced shutdown - some connections did not close in time");
// //     process.exit(1);
// //   }, 10_000).unref();
// // }

// // process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
// // process.on("SIGINT", () => gracefulShutdown("SIGINT"));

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
// import counterGuard from "./services/counterGuard.service";
// // import { getMqttClient } from "./devices/mqtt.client";
// import { swaggerSpec } from "./config/swagger.config";
// import { startScheduler } from "./cron/scheduler";
// import healthRouter from "./routers/v1/health.router";
// import filesRouter from "./routers/v1/files.router";
// import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// const app = express();

// // NEW - Railway sits in front of this server as a proxy. Without this,
// // req.ip is always the proxy's address, so every reader request that has no
// // deviceId in its body (GET_TIME, DownloadImg, getUpdateFile) is counted
// // against ONE shared rate-limit bucket. "1" = trust exactly one proxy hop.
// app.set("trust proxy", 1);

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

// // NEW - Razorpay's webhook signature is an HMAC computed over the
// // RAW request bytes, not the parsed-then-reserialized JSON (see
// // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // why that distinction matters). express.json() below would consume
// // the request stream and hand the route a plain parsed object with
// // no way to get the original bytes back - so THIS ONE PATH must be
// // routed through express.raw() instead, and never touch express.json()
// // at all. Every other route is completely unaffected: this only
// // intercepts the exact webhook URL, matched BEFORE the app-wide
// // express.json() below ever runs for it.
// app.use(
//   "/api/v1/payments/razorpay/webhook",
//   express.raw({ type: "application/json" }),
// );

// app.use(express.json());

// // Counter (device mapping): reads the optional x-counter-* proof headers and
// // opens the per-request counter context. Does nothing for a request without
// // them, and nothing at all while DEVICE_MAPPING=off.
// app.use(counterGuard.middleware);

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
// // NEW - keep connections open longer than Railway's proxy keeps them, so a
// // reader that re-uses its TLS connection is not dropped between two calls
// // (a dropped connection forces a fresh TLS handshake = extra delay on every call).
// server.keepAliveTimeout = 65_000;
// server.headersTimeout = 66_000;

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

// // // import "./types/express";
// // /// <reference path="./types/express/index.d.ts" />
// // import * as Sentry from "@sentry/node";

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
// // import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// // // import readerGatewayRouter from "./routers/v1/readerGateway.router";
// // const app = express();

// // app.use(helmet({ contentSecurityPolicy: false }));
// // app.use(
// //   cors({
// //     origin: (process.env.CORS_ORIGINS || "http://localhost:3000").split(","),
// //     credentials: true,
// //   }),
// // );

// // app.use(
// //   compression({
// //     filter: (req, res) => {
// //       if (res.getHeader("x-no-compression")) return false;
// //       return compression.filter(req, res);
// //     },
// //   }),
// // );

// // // NEW - Razorpay's webhook signature is an HMAC computed over the
// // // RAW request bytes, not the parsed-then-reserialized JSON (see
// // // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // // why that distinction matters). express.json() below would consume
// // // the request stream and hand the route a plain parsed object with
// // // no way to get the original bytes back - so THIS ONE PATH must be
// // // routed through express.raw() instead, and never touch express.json()
// // // at all. Every other route is completely unaffected: this only
// // // intercepts the exact webhook URL, matched BEFORE the app-wide
// // // express.json() below ever runs for it.
// // app.use(
// //   "/api/v1/payments/razorpay/webhook",
// //   express.raw({ type: "application/json" }),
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
// // app.use("/files", filesRouter);
// // // app.use("/", readerGatewayRouter);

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

// // // FIXED - was a bare app.listen() with no return value captured.
// // // Railway sends SIGTERM to the process on every deploy/restart -
// // // without handling it, Node kills the process IMMEDIATELY, cutting
// // // off any request that happens to be mid-flight at that exact
// // // moment (e.g. a CONFIRM_PLAY deducting a wallet balance, or an EOD
// // // email being sent). Capturing the http.Server instance that
// // // app.listen() returns lets us call .close() on it below, which
// // // stops accepting brand-new connections but lets already-in-progress
// // // requests finish naturally before the process actually exits.
// // const server = app.listen(serverConfig.PORT, () => {
// //   logger.info(`Server is running on http://localhost:${serverConfig.PORT}`);
// //   logger.info(`Press Ctrl+C to stop the server.`);
// //   logger.info("Database connection has been established successfully.");
// //   startScheduler();
// //   registerCashDrawerHooks();
// //   // getMqttClient();
// // });

// // // NEW - graceful shutdown. Railway (and most container platforms)
// // // send SIGTERM as the "please stop soon" signal before eventually
// // // force-killing the process - this listens for it and shuts down
// // // cleanly instead of dying instantly:
// // //   1. server.close() stops Express from accepting NEW connections,
// // //      but does NOT kill requests already in progress - those run
// // //      to completion and send their normal response.
// // //   2. Once every in-flight request has finished, close()'s own
// // //      callback fires and we exit(0) - a clean, intentional exit.
// // //   3. The 10-second setTimeout is a safety net ONLY - if something
// // //      is somehow still hanging (a stuck DB query, etc.) past 10s,
// // //      force-exit rather than let Railway's own hard-kill timeout be
// // //      the only thing that ever stops the process.
// // // SIGINT is the same signal Ctrl+C sends locally, handled identically
// // // so local dev shuts down the same clean way.
// // function gracefulShutdown(signal: string) {
// //   logger.info(`${signal} received - shutting down gracefully`);

// //   server.close(() => {
// //     logger.info("All connections closed - exiting");
// //     process.exit(0);
// //   });

// //   setTimeout(() => {
// //     logger.warn("Forced shutdown - some connections did not close in time");
// //     process.exit(1);
// //   }, 10_000).unref();
// // }

// // process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
// // process.on("SIGINT", () => gracefulShutdown("SIGINT"));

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

// // NEW - Railway sits in front of this server as a proxy. Without this,
// // req.ip is always the proxy's address, so every reader request that has no
// // deviceId in its body (GET_TIME, DownloadImg, getUpdateFile) is counted
// // against ONE shared rate-limit bucket. "1" = trust exactly one proxy hop.
// app.set("trust proxy", 1);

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

// // NEW - Razorpay's webhook signature is an HMAC computed over the
// // RAW request bytes, not the parsed-then-reserialized JSON (see
// // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // why that distinction matters). express.json() below would consume
// // the request stream and hand the route a plain parsed object with
// // no way to get the original bytes back - so THIS ONE PATH must be
// // routed through express.raw() instead, and never touch express.json()
// // at all. Every other route is completely unaffected: this only
// // intercepts the exact webhook URL, matched BEFORE the app-wide
// // express.json() below ever runs for it.
// app.use(
//   "/api/v1/payments/razorpay/webhook",
//   express.raw({ type: "application/json" }),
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
// // NEW - keep connections open longer than Railway's proxy keeps them, so a
// // reader that re-uses its TLS connection is not dropped between two calls
// // (a dropped connection forces a fresh TLS handshake = extra delay on every call).
// server.keepAliveTimeout = 65_000;
// server.headersTimeout = 66_000;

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

// // NEW - Razorpay's webhook signature is an HMAC computed over the
// // RAW request bytes, not the parsed-then-reserialized JSON (see
// // verifyRazorpayWebhookSignature in payment.service.ts for exactly
// // why that distinction matters). express.json() below would consume
// // the request stream and hand the route a plain parsed object with
// // no way to get the original bytes back - so THIS ONE PATH must be
// // routed through express.raw() instead, and never touch express.json()
// // at all. Every other route is completely unaffected: this only
// // intercepts the exact webhook URL, matched BEFORE the app-wide
// // express.json() below ever runs for it.
// app.use(
//   "/api/v1/payments/razorpay/webhook",
//   express.raw({ type: "application/json" }),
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
import counterGuard from "./services/counterGuard.service";
// import { getMqttClient } from "./devices/mqtt.client";
import { swaggerSpec } from "./config/swagger.config";
import { startScheduler } from "./cron/scheduler";
import { initRealtime } from "./services/realtime.service";
import healthRouter from "./routers/v1/health.router";
import filesRouter from "./routers/v1/files.router";
import { registerCashDrawerHooks } from "./services/cashDrawerHooks.service";
// import readerGatewayRouter from "./routers/v1/readerGateway.router";
const app = express();

// NEW - Railway sits in front of this server as a proxy. Without this,
// req.ip is always the proxy's address, so every reader request that has no
// deviceId in its body (GET_TIME, DownloadImg, getUpdateFile) is counted
// against ONE shared rate-limit bucket. "1" = trust exactly one proxy hop.
app.set("trust proxy", 1);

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

// Counter (device mapping): reads the optional x-counter-* proof headers and
// opens the per-request counter context. Does nothing for a request without
// them, and nothing at all while DEVICE_MAPPING=off.
app.use(counterGuard.middleware);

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
  // Live chat + live-session signalling (Socket.IO). Off-switch: REALTIME=off
  if (process.env.REALTIME !== "off") {
    initRealtime(server).catch((err) =>
      logger.error(`[realtime] failed to start: ${err?.message}`),
    );
  }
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
// NEW - keep connections open longer than Railway's proxy keeps them, so a
// reader that re-uses its TLS connection is not dropped between two calls
// (a dropped connection forces a fresh TLS handshake = extra delay on every call).
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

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

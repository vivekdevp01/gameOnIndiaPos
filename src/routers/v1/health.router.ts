// src/routers/health.router.ts
//
// Deliberately outside auth entirely - this is what your Electron
// app's networkWatcher pings every 10 seconds to decide "am I
// online," and it needs to succeed or fail on connectivity alone,
// not get tangled up in token expiry or auth middleware. Checks the
// actual database connection too, not just "is Express running" -
// a server that's up but can't reach MySQL should count as unhealthy,
// since nothing useful can happen either way.
import express from "express";
import sequelize from "../../db/models/sequelize";

const healthRouter = express.Router();

healthRouter.get("/", async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      status: "ok",
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      db: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

export default healthRouter;

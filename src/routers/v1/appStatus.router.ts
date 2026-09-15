import express from "express";
import PlatformSettings from "../../db/models/platformSettings";

const appStatusRouter = express.Router();

// Public, deliberately - the customer app calls this before login
// even matters. Fails OPEN on any DB error: a hiccup here should
// never accidentally lock every customer out of the app; only an
// explicit maintenanceMode:true row ever triggers the screen.
appStatusRouter.get("/", async (req, res) => {
  try {
    const settings = await PlatformSettings.findByPk(1);
    res.status(200).json({
      maintenance: settings?.maintenanceMode ?? false,
      message: settings?.maintenanceMessage ?? null,
    });
  } catch {
    res.status(200).json({ maintenance: false, message: null });
  }
});

export default appStatusRouter;

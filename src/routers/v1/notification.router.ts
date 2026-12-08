import express from "express";
import { authenticate } from "../../middlewares/authenticate.middleware";
import {
  listHandler,
  unreadCountHandler,
  markReadHandler,
  markAllReadHandler,
  getPrefsHandler,
  setPrefsHandler,
} from "../../controllers/notification.controller";

/** The in-app bell. Every signed-in user only ever sees their own rows. */
const notificationRouter = express.Router();
notificationRouter.use(authenticate);
notificationRouter.get("/", listHandler);
notificationRouter.get("/unread-count", unreadCountHandler);
notificationRouter.post("/read", markReadHandler);
notificationRouter.post("/read-all", markAllReadHandler);
notificationRouter.get("/preferences", getPrefsHandler);
notificationRouter.put("/preferences", setPrefsHandler);

export default notificationRouter;

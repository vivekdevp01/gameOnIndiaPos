import express from "express";
import {
  getSegmentCountsHandler,
  listSegmentCustomersHandler,
  listCustomSegmentHandler,
} from "../../controllers/customerSegment.controller";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

const customerSegmentRouter = express.Router();
customerSegmentRouter.use(authenticate);
customerSegmentRouter.use(authorize("tenant_super_admin", "location_admin"));

customerSegmentRouter.get("/counts", getSegmentCountsHandler);
// NEW - custom filter builder. POST because the filter combination
// is a real payload (7+ optional fields), not something that belongs
// in a query string.
customerSegmentRouter.post("/custom", listCustomSegmentHandler);
customerSegmentRouter.get("/:segment", listSegmentCustomersHandler);

export default customerSegmentRouter;

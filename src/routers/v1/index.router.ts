import express from "express";
import pingRouter from "./ping.router";
import tenantRouter from "./tenant.router";
import locationRouter from "./location.router";
import authRouter from "./auth.router";
import userRouter from "./user.router";
import customerRouter from "./customer.router";
import cardRouter from "./card.router";
import deviceRouter from "./device.router";
import expenseRouter from "./expense.router";
import couponRouter from "./coupon.router";
import inventoryRouter from "./inventory.router";
import prizeRouter from "./prize.router";
import redemptionRouter from "./redemption.router";
import readerGatewayRouter from "./readerGateway.router"
const v1Router = express.Router();

v1Router.use("/ping", pingRouter);
v1Router.use("/tenants", tenantRouter);
v1Router.use("/locations", locationRouter);
v1Router.use("/auth", authRouter);
v1Router.use("/users", userRouter);
v1Router.use("/customers", customerRouter);
v1Router.use("/cards", cardRouter);
v1Router.use("/devices", deviceRouter);
v1Router.use("/expenses", expenseRouter);
v1Router.use("/coupons", couponRouter);
v1Router.use("/inventory", inventoryRouter);
v1Router.use("/prizes", prizeRouter);
v1Router.use("/redemptions", redemptionRouter);
v1Router.use("/reader-gateway", readerGatewayRouter);

export default v1Router;

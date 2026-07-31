import express from "express";
import { loginHandler,getMeHandler,changePasswordHandler,refreshTokenHandler } from "../../controllers/auth.controller";
import { validateRequestBody } from "../../validators";
import { loginSchema } from "../../dto/auth.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";

const authRouter = express.Router();

authRouter.post("/login", validateRequestBody(loginSchema), loginHandler);
authRouter.get("/me", authenticate, getMeHandler);
authRouter.post("/change-password", authenticate, changePasswordHandler);
authRouter.post("/refresh", refreshTokenHandler);

export default authRouter;
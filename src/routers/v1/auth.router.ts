// // import express from "express";
// // import {
// //   loginHandler,
// //   getMeHandler,
// //   changePasswordHandler,
// //   refreshTokenHandler,
// //   logoutHandler,
// // } from "../../controllers/auth.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loginSchema } from "../../dto/auth.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";

// // const authRouter = express.Router();

// // /**
// //  * @openapi
// //  * /auth/login:
// //  *   post:
// //  *     summary: Staff login
// //  *     tags: [Auth]
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [username, password]
// //  *             properties:
// //  *               username:
// //  *                 type: string
// //  *                 example: owner@gameon
// //  *               password:
// //  *                 type: string
// //  *                 example: ChangeMe123!
// //  *     responses:
// //  *       200:
// //  *         description: Login successful, returns a JWT
// //  *         content:
// //  *           application/json:
// //  *             schema:
// //  *               type: object
// //  *               properties:
// //  *                 success:
// //  *                   type: boolean
// //  *                 data:
// //  *                   type: object
// //  *                   properties:
// //  *                     token:
// //  *                       type: string
// //  *                     user:
// //  *                       type: object
// //  *       401:
// //  *         description: Invalid username or password
// //  */
// // authRouter.post("/login", validateRequestBody(loginSchema), loginHandler);

// // /**
// //  * @openapi
// //  * /auth/me:
// //  *   get:
// //  *     summary: Get the currently logged-in user's profile
// //  *     tags: [Auth]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Current user profile
// //  *       401:
// //  *         description: Missing or invalid token
// //  */
// // authRouter.get("/me", authenticate, getMeHandler);

// // /**
// //  * @openapi
// //  * /auth/change-password:
// //  *   post:
// //  *     summary: Change the logged-in user's password
// //  *     tags: [Auth]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [oldPassword, newPassword]
// //  *             properties:
// //  *               oldPassword:
// //  *                 type: string
// //  *               newPassword:
// //  *                 type: string
// //  *                 minLength: 8
// //  *     responses:
// //  *       200:
// //  *         description: Password changed successfully
// //  *       400:
// //  *         description: Current password is incorrect
// //  */
// // authRouter.post("/change-password", authenticate, changePasswordHandler);

// // /**
// //  * @openapi
// //  * /auth/refresh:
// //  *   post:
// //  *     summary: Get a fresh token from a still-valid one
// //  *     tags: [Auth]
// //  *     responses:
// //  *       200:
// //  *         description: New token issued
// //  *       401:
// //  *         description: Invalid or expired token
// //  */
// // authRouter.post("/refresh", refreshTokenHandler);

// // /**
// //  * @openapi
// //  * /auth/logout:
// //  *   post:
// //  *     summary: Record a logout event
// //  *     tags: [Auth]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Logout recorded
// //  *       401:
// //  *         description: Missing or invalid token
// //  */
// // authRouter.post("/logout", authenticate, logoutHandler);

// // export default authRouter;

// // import express from "express";
// // import {
// //   loginHandler,
// //   getMeHandler,
// //   changePasswordHandler,
// //   refreshTokenHandler,
// // } from "../../controllers/auth.controller";
// // import { validateRequestBody } from "../../validators";
// // import { loginSchema } from "../../dto/auth.dto";
// // import { authenticate } from "../../middlewares/authenticate.middleware";

// // const authRouter = express.Router();

// // /**
// //  * @openapi
// //  * /auth/login:
// //  *   post:
// //  *     summary: Staff login
// //  *     tags: [Auth]
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [username, password]
// //  *             properties:
// //  *               username:
// //  *                 type: string
// //  *                 example: owner@gameon
// //  *               password:
// //  *                 type: string
// //  *                 example: ChangeMe123!
// //  *     responses:
// //  *       200:
// //  *         description: Login successful, returns a JWT
// //  *         content:
// //  *           application/json:
// //  *             schema:
// //  *               type: object
// //  *               properties:
// //  *                 success:
// //  *                   type: boolean
// //  *                 data:
// //  *                   type: object
// //  *                   properties:
// //  *                     token:
// //  *                       type: string
// //  *                     user:
// //  *                       type: object
// //  *       401:
// //  *         description: Invalid username or password
// //  */
// // authRouter.post("/login", validateRequestBody(loginSchema), loginHandler);

// // /**
// //  * @openapi
// //  * /auth/me:
// //  *   get:
// //  *     summary: Get the currently logged-in user's profile
// //  *     tags: [Auth]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     responses:
// //  *       200:
// //  *         description: Current user profile
// //  *       401:
// //  *         description: Missing or invalid token
// //  */
// // authRouter.get("/me", authenticate, getMeHandler);

// // /**
// //  * @openapi
// //  * /auth/change-password:
// //  *   post:
// //  *     summary: Change the logged-in user's password
// //  *     tags: [Auth]
// //  *     security:
// //  *       - bearerAuth: []
// //  *     requestBody:
// //  *       required: true
// //  *       content:
// //  *         application/json:
// //  *           schema:
// //  *             type: object
// //  *             required: [oldPassword, newPassword]
// //  *             properties:
// //  *               oldPassword:
// //  *                 type: string
// //  *               newPassword:
// //  *                 type: string
// //  *                 minLength: 8
// //  *     responses:
// //  *       200:
// //  *         description: Password changed successfully
// //  *       400:
// //  *         description: Current password is incorrect
// //  */
// // authRouter.post("/change-password", authenticate, changePasswordHandler);

// // /**
// //  * @openapi
// //  * /auth/refresh:
// //  *   post:
// //  *     summary: Get a fresh token from a still-valid one
// //  *     tags: [Auth]
// //  *     responses:
// //  *       200:
// //  *         description: New token issued
// //  *       401:
// //  *         description: Invalid or expired token
// //  */
// // authRouter.post("/refresh", refreshTokenHandler);

// // export default authRouter;

// import express from "express";
// import {
//   loginHandler,
//   getMeHandler,
//   changePasswordHandler,
//   refreshTokenHandler,
//   logoutHandler,
// } from "../../controllers/auth.controller";
// import { validateRequestBody } from "../../validators";
// import { loginSchema } from "../../dto/auth.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";
// import {
//   loginIpLimiter,
//   refreshIpLimiter,
// } from "../../middlewares/loginRateLimit.middleware";

// const authRouter = express.Router();

// /**
//  * @openapi
//  * /auth/login:
//  *   post:
//  *     summary: Staff login
//  *     tags: [Auth]
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [username, password]
//  *             properties:
//  *               username:
//  *                 type: string
//  *                 example: owner@gameon
//  *               password:
//  *                 type: string
//  *                 example: ChangeMe123!
//  *     responses:
//  *       200:
//  *         description: Login successful, returns a JWT
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                 data:
//  *                   type: object
//  *                   properties:
//  *                     token:
//  *                       type: string
//  *                     user:
//  *                       type: object
//  *       401:
//  *         description: Invalid username or password
//  */
// authRouter.post(
//   "/login",
//   loginIpLimiter,
//   validateRequestBody(loginSchema),
//   loginHandler,
// );

// /**
//  * @openapi
//  * /auth/me:
//  *   get:
//  *     summary: Get the currently logged-in user's profile
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Current user profile
//  *       401:
//  *         description: Missing or invalid token
//  */
// authRouter.get("/me", authenticate, getMeHandler);

// /**
//  * @openapi
//  * /auth/change-password:
//  *   post:
//  *     summary: Change the logged-in user's password
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [oldPassword, newPassword]
//  *             properties:
//  *               oldPassword:
//  *                 type: string
//  *               newPassword:
//  *                 type: string
//  *                 minLength: 8
//  *     responses:
//  *       200:
//  *         description: Password changed successfully
//  *       400:
//  *         description: Current password is incorrect
//  */
// authRouter.post("/change-password", authenticate, changePasswordHandler);

// /**
//  * @openapi
//  * /auth/refresh:
//  *   post:
//  *     summary: Get a fresh token from a still-valid one
//  *     tags: [Auth]
//  *     responses:
//  *       200:
//  *         description: New token issued
//  *       401:
//  *         description: Invalid or expired token
//  */
// authRouter.post("/refresh", refreshIpLimiter, refreshTokenHandler);

// /**
//  * @openapi
//  * /auth/logout:
//  *   post:
//  *     summary: Record a logout event
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Logout recorded
//  *       401:
//  *         description: Missing or invalid token
//  */
// authRouter.post("/logout", authenticate, logoutHandler);

// export default authRouter;

// import express from "express";
// import {
//   loginHandler,
//   getMeHandler,
//   changePasswordHandler,
//   refreshTokenHandler,
//   logoutHandler,
// } from "../../controllers/auth.controller";
// import { validateRequestBody } from "../../validators";
// import { loginSchema } from "../../dto/auth.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";

// const authRouter = express.Router();

// /**
//  * @openapi
//  * /auth/login:
//  *   post:
//  *     summary: Staff login
//  *     tags: [Auth]
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [username, password]
//  *             properties:
//  *               username:
//  *                 type: string
//  *                 example: owner@gameon
//  *               password:
//  *                 type: string
//  *                 example: ChangeMe123!
//  *     responses:
//  *       200:
//  *         description: Login successful, returns a JWT
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                 data:
//  *                   type: object
//  *                   properties:
//  *                     token:
//  *                       type: string
//  *                     user:
//  *                       type: object
//  *       401:
//  *         description: Invalid username or password
//  */
// authRouter.post("/login", validateRequestBody(loginSchema), loginHandler);

// /**
//  * @openapi
//  * /auth/me:
//  *   get:
//  *     summary: Get the currently logged-in user's profile
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Current user profile
//  *       401:
//  *         description: Missing or invalid token
//  */
// authRouter.get("/me", authenticate, getMeHandler);

// /**
//  * @openapi
//  * /auth/change-password:
//  *   post:
//  *     summary: Change the logged-in user's password
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [oldPassword, newPassword]
//  *             properties:
//  *               oldPassword:
//  *                 type: string
//  *               newPassword:
//  *                 type: string
//  *                 minLength: 8
//  *     responses:
//  *       200:
//  *         description: Password changed successfully
//  *       400:
//  *         description: Current password is incorrect
//  */
// authRouter.post("/change-password", authenticate, changePasswordHandler);

// /**
//  * @openapi
//  * /auth/refresh:
//  *   post:
//  *     summary: Get a fresh token from a still-valid one
//  *     tags: [Auth]
//  *     responses:
//  *       200:
//  *         description: New token issued
//  *       401:
//  *         description: Invalid or expired token
//  */
// authRouter.post("/refresh", refreshTokenHandler);

// /**
//  * @openapi
//  * /auth/logout:
//  *   post:
//  *     summary: Record a logout event
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Logout recorded
//  *       401:
//  *         description: Missing or invalid token
//  */
// authRouter.post("/logout", authenticate, logoutHandler);

// export default authRouter;

// import express from "express";
// import {
//   loginHandler,
//   getMeHandler,
//   changePasswordHandler,
//   refreshTokenHandler,
// } from "../../controllers/auth.controller";
// import { validateRequestBody } from "../../validators";
// import { loginSchema } from "../../dto/auth.dto";
// import { authenticate } from "../../middlewares/authenticate.middleware";

// const authRouter = express.Router();

// /**
//  * @openapi
//  * /auth/login:
//  *   post:
//  *     summary: Staff login
//  *     tags: [Auth]
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [username, password]
//  *             properties:
//  *               username:
//  *                 type: string
//  *                 example: owner@gameon
//  *               password:
//  *                 type: string
//  *                 example: ChangeMe123!
//  *     responses:
//  *       200:
//  *         description: Login successful, returns a JWT
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                 data:
//  *                   type: object
//  *                   properties:
//  *                     token:
//  *                       type: string
//  *                     user:
//  *                       type: object
//  *       401:
//  *         description: Invalid username or password
//  */
// authRouter.post("/login", validateRequestBody(loginSchema), loginHandler);

// /**
//  * @openapi
//  * /auth/me:
//  *   get:
//  *     summary: Get the currently logged-in user's profile
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: Current user profile
//  *       401:
//  *         description: Missing or invalid token
//  */
// authRouter.get("/me", authenticate, getMeHandler);

// /**
//  * @openapi
//  * /auth/change-password:
//  *   post:
//  *     summary: Change the logged-in user's password
//  *     tags: [Auth]
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             type: object
//  *             required: [oldPassword, newPassword]
//  *             properties:
//  *               oldPassword:
//  *                 type: string
//  *               newPassword:
//  *                 type: string
//  *                 minLength: 8
//  *     responses:
//  *       200:
//  *         description: Password changed successfully
//  *       400:
//  *         description: Current password is incorrect
//  */
// authRouter.post("/change-password", authenticate, changePasswordHandler);

// /**
//  * @openapi
//  * /auth/refresh:
//  *   post:
//  *     summary: Get a fresh token from a still-valid one
//  *     tags: [Auth]
//  *     responses:
//  *       200:
//  *         description: New token issued
//  *       401:
//  *         description: Invalid or expired token
//  */
// authRouter.post("/refresh", refreshTokenHandler);

// export default authRouter;

import express from "express";
import {
  loginHandler,
  getMeHandler,
  changePasswordHandler,
  refreshTokenHandler,
  logoutHandler,
} from "../../controllers/auth.controller";
import { validateRequestBody } from "../../validators";
import { loginSchema } from "../../dto/auth.dto";
import { authenticate } from "../../middlewares/authenticate.middleware";
import {
  loginIpLimiter,
  refreshIpLimiter,
} from "../../middlewares/loginRateLimit.middleware";

const authRouter = express.Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Staff login
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username:
 *                 type: string
 *                 example: owner@gameon
 *               password:
 *                 type: string
 *                 example: ChangeMe123!
 *               tenant:
 *                 type: string
 *                 description: Optional company code (slug). Needed only when several companies use the same username.
 *               scope:
 *                 type: string
 *                 enum: [platform]
 *                 description: Optional. "platform" = sign-in page for platform staff.
 *     responses:
 *       200:
 *         description: Login successful, returns a JWT
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                     user:
 *                       type: object
 *       401:
 *         description: Invalid username or password
 */
authRouter.post(
  "/login",
  loginIpLimiter,
  validateRequestBody(loginSchema),
  loginHandler,
);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get the currently logged-in user's profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 *       401:
 *         description: Missing or invalid token
 */
authRouter.get("/me", authenticate, getMeHandler);

/**
 * @openapi
 * /auth/change-password:
 *   post:
 *     summary: Change the logged-in user's password
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [oldPassword, newPassword]
 *             properties:
 *               oldPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Current password is incorrect
 */
authRouter.post("/change-password", authenticate, changePasswordHandler);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     summary: Get a fresh token from a still-valid one
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: New token issued
 *       401:
 *         description: Invalid or expired token
 */
authRouter.post("/refresh", refreshIpLimiter, refreshTokenHandler);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Record a logout event
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout recorded
 *       401:
 *         description: Missing or invalid token
 */
authRouter.post("/logout", authenticate, logoutHandler);

export default authRouter;

import express from "express";
import { serveFileHandler } from "../../controllers/files.controller";

const filesRouter = express.Router();
filesRouter.get("/*splat", serveFileHandler); // wildcard - keys have slashes

export default filesRouter;

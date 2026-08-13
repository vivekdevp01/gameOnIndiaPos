// middlewares/noTransform.middleware.ts — new file
import { Request, Response, NextFunction } from "express";

// Cache-Control: no-transform is the HTTP/1.1 spec-defined way to tell
// ANY compliant intermediary (proxy, CDN, Railway's edge) "do not modify
// this response's encoding or content in any way, pass it through
// exactly as-is." Content-Encoding: identity reinforces the same intent
// more explicitly. Together, these are the strongest signal an app can
// send without controlling the proxy itself - whether Railway's specific
// edge actually honors this is what step 3 below will prove either way.
export function noTransform(req: Request, res: Response, next: NextFunction) {
  res.setHeader("Cache-Control", "no-transform");
  res.setHeader("Content-Encoding", "identity");
  next();
}

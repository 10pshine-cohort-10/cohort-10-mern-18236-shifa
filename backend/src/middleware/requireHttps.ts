import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

// In production, refuse plain HTTP so passwords and tokens are never sent unencrypted.
// Behind a reverse proxy, set TRUST_PROXY so req.secure reflects the original request.
export const requireHttps = (req: Request, res: Response, next: NextFunction): void => {
  if (!env.isProduction || req.secure) {
    next();
    return;
  }
  res.status(403).json({ message: "HTTPS is required" });
};
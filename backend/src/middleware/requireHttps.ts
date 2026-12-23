import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

export const requireHttps = (req: Request, res: Response, next: NextFunction): void => {
  if (env.allowInsecureHttp || req.secure) {
    next();
    return;
  }
  res.status(403).json({ message: "HTTPS is required" });
};
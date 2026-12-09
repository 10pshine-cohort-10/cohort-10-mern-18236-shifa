import { NextFunction, Request, Response } from "express";
import { logger } from "../config/logger";

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  logger.error({ err: error, method: req.method, path: req.path }, "Unhandled error");

  if (res.headersSent) {
    next(error);
    return;
  }

  res.status(500).json({ message: "Internal server error" });
};
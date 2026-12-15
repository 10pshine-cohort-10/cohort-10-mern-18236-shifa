import { NextFunction, Request, Response } from "express";
import { checkDatabaseConnection } from "../config/database";

export const getHealth = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const isDatabaseUp: boolean = await checkDatabaseConnection();
    res.status(isDatabaseUp ? 200 : 503).json({
      status: isDatabaseUp ? "ok" : "error",
      database: isDatabaseUp ? "connected" : "unavailable",
    });
  } catch (error) {
    next(error);
  }
};
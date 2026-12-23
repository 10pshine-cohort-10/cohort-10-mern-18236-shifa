import { NextFunction, Request, Response } from "express";
import { logger } from "../config/logger";
import { AppError } from "../errors/AppError";

const getClientErrorStatus = (error: unknown): number | undefined => {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown };
  const code: unknown = status ?? statusCode;
  if (typeof code === "number" && Number.isInteger(code) && code >= 400 && code < 500) {
    return code;
  }
  return undefined;
};

const getErrorType = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  const { type } = error as { type?: unknown };
  return typeof type === "string" ? type : undefined;
};

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const clientStatus: number | undefined = getClientErrorStatus(error);

  if (clientStatus === undefined) {
    logger.error(
      {
        errorName: error.name,
        errorMessage: error.message,
        stack: error.stack,
        method: req.method,
        path: req.path,
      },
      "Unhandled server error"
    );
  } else {
    // Log only safe details. The raw request body and message can contain secrets.
    logger.warn(
      {
        errorName: error.name,
        errorType: getErrorType(error),
        statusCode: clientStatus,
        method: req.method,
        path: req.path,
      },
      "Client request error"
    );
  }

  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError && clientStatus !== undefined) {
    res.status(clientStatus).json({ message: error.message });
    return;
  }

  if (clientStatus !== undefined) {
    res.status(clientStatus).json({ message: "Invalid request" });
    return;
  }

  res.status(500).json({ message: "Internal server error" });
};
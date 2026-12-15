import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { getUserFromToken, PublicUser } from "../services/authService";

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

const BEARER_PREFIX = "Bearer ";

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const header: string | undefined = req.headers.authorization;
    if (header === undefined || !header.startsWith(BEARER_PREFIX)) {
      throw new AppError(401, "Authentication token is missing");
    }
    const token: string = header.slice(BEARER_PREFIX.length).trim();
    if (token.length === 0) {
      throw new AppError(401, "Authentication token is missing");
    }
    req.user = await getUserFromToken(token);
    next();
  } catch (error) {
    next(error);
  }
};
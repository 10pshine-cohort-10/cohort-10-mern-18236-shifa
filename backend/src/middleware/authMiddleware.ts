import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedSession, getUserFromToken, PublicUser } from "../services/authService";

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
  tokenVersion?: number;
}

const BEARER_SCHEME = "bearer ";

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const header: string | undefined = req.headers.authorization;
    if (
      header === undefined ||
      header.slice(0, BEARER_SCHEME.length).toLowerCase() !== BEARER_SCHEME
    ) {
      throw new AppError(401, "Authentication token is missing");
    }
    const token: string = header.slice(BEARER_SCHEME.length).trim();
    if (token.length === 0) {
      throw new AppError(401, "Authentication token is missing");
    }
    const session: AuthenticatedSession = await getUserFromToken(token);
    req.user = session.user;
    req.tokenVersion = session.tokenVersion;
    next();
  } catch (error) {
    next(error);
  }
};
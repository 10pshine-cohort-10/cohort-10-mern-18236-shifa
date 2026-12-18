import { NextFunction, Request, Response } from "express";
import { logger } from "../config/logger";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import { AuthResult, login, logout, signup } from "../services/authService";
import { validateLogin, validateSignup } from "../validators/authValidator";

export const signupHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result: AuthResult = await signup(validateSignup(req.body));
    logger.info({ userId: result.user.id }, "User signed up");
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

export const loginHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result: AuthResult = await login(validateLogin(req.body));
    logger.info({ userId: result.user.id }, "User logged in");
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const logoutHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (req.user === undefined || req.tokenVersion === undefined) {
      throw new AppError(401, "Authentication required");
    }
    await logout(req.user.id, req.tokenVersion);
    logger.info({ userId: req.user.id }, "User logged out");
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    next(error);
  }
};
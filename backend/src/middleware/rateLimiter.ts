import { Request } from "express";
import { rateLimit, RateLimitRequestHandler } from "express-rate-limit";
import { AuthenticatedRequest } from "./authMiddleware";

const WINDOW_MS: number = 15 * 60 * 1000;
const MAX_ATTEMPTS: number = 20;

export const authRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: WINDOW_MS,
  limit: MAX_ATTEMPTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

const LOGOUT_MAX_ATTEMPTS: number = 30;

export const logoutRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: WINDOW_MS,
  limit: LOGOUT_MAX_ATTEMPTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});


const NOTES_MAX_REQUESTS: number = 300;

export const notesRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: WINDOW_MS,
  limit: NOTES_MAX_REQUESTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req: Request): string => {
    const userId: number | undefined = (req as AuthenticatedRequest).user?.id;
    return userId === undefined ? "unauthenticated" : `user-${userId}`;
  },
  message: { message: "Too many requests, please try again later" },
});


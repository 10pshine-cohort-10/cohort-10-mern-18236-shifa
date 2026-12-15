import rateLimit, { RateLimitRequestHandler } from "express-rate-limit";

const WINDOW_MS: number = 15 * 60 * 1000;
const MAX_ATTEMPTS = 20;

export const authRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: WINDOW_MS,
  limit: MAX_ATTEMPTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});
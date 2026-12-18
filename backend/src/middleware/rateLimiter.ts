import rateLimit, { RateLimitRequestHandler } from "express-rate-limit";

const WINDOW_MS: number = 15 * 60 * 1000;
const MAX_ATTEMPTS: number = 20;

// Limits are counted per client IP. Behind a reverse proxy, set TRUST_PROXY (hop count or proxy IPs) in .env
// so the real client IP is used instead of the proxy's IP (otherwise all users share one limit).
export const authRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: WINDOW_MS,
  limit: MAX_ATTEMPTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

const LOGOUT_MAX_ATTEMPTS: number = 30;

// Separate limiter for logout, so token holders cannot drive unlimited database
// reads and writes. It has its own counter, so it does not use up the signup/login limit.
export const logoutRateLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: WINDOW_MS,
  limit: LOGOUT_MAX_ATTEMPTS,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});
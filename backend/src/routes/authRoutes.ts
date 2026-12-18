import { Router } from "express";
import { loginHandler, logoutHandler, signupHandler } from "../controllers/authController";
import { authenticate } from "../middleware/authMiddleware";
import { authRateLimiter, logoutRateLimiter } from "../middleware/rateLimiter";

const authRouter: Router = Router();

authRouter.post("/signup", authRateLimiter, signupHandler);
authRouter.post("/login", authRateLimiter, loginHandler);
authRouter.post("/logout", logoutRateLimiter, authenticate, logoutHandler);

export default authRouter;
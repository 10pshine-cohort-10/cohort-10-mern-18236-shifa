import { Router } from "express";
import { loginHandler, logoutHandler, signupHandler } from "../controllers/authController";
import { authenticate } from "../middleware/authMiddleware";

const authRouter: Router = Router();

authRouter.post("/signup", signupHandler);
authRouter.post("/login", loginHandler);
authRouter.post("/logout", authenticate, logoutHandler);

export default authRouter;
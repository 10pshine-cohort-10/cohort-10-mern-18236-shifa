import express, { Express } from "express";
import { IncomingMessage, ServerResponse } from "node:http";
import pinoHttp from "pino-http";
import { logger } from "./config/logger";
import healthRouter from "./routes/healthRoutes";
import authRouter from "./routes/authRoutes";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req: (req: IncomingMessage) => ({
        method: req.method,
        url: req.url?.split("?")[0],
      }),
      res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
    },
    customLogLevel: (_req: IncomingMessage, res: ServerResponse, error?: Error) => {
      if (error !== undefined || res.statusCode >= 500) {
        return "error";
      }
      if (res.statusCode >= 400) {
        return "warn";
      }
      return "info";
    },
  })
);
app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
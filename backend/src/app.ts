import express, { Express } from "express";
import { IncomingMessage, ServerResponse } from "node:http";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./config/logger";
import healthRouter from "./routes/healthRoutes";
import authRouter from "./routes/authRoutes";
import noteRouter from "./routes/noteRoutes";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import { requireHttps } from "./middleware/requireHttps";

const app: Express = express();

app.set("trust proxy", env.trustProxy);
app.disable("x-powered-by");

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
// Health check stays reachable over plain HTTP so load balancers and monitors keep working.
app.use("/api/health", healthRouter);
app.use(requireHttps);
// Notes allow 50,000 characters. Non-English text and JSON escaping can take up to 6 bytes
// per character, so the notes routes get a larger (still bounded) body limit.
app.use("/api/notes", express.json({ limit: "512kb" }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", authRouter);
app.use("/api/notes", noteRouter);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
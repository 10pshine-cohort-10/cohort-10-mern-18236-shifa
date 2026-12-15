import pino, { Logger } from "pino";
import { env } from "./env";

const isDevelopment: boolean = env.nodeEnv === "development";

export const logger: Logger = pino({
  level: isDevelopment ? "debug" : "info",
  redact: {
    paths: [
      "password",
      "token",
      "*.password",
      "*.token",
      "req.headers.authorization",
      "req.headers.cookie",
    ],
    censor: "[REDACTED]",
  },
  ...(isDevelopment
    ? { transport: { target: "pino-pretty", options: { colorize: true } } }
    : {}),
});
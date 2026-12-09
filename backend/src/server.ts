import { Server } from "node:http";
import app from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { checkDatabaseConnection, closeDatabase } from "./config/database";

const SHUTDOWN_TIMEOUT_MS = 10000;

const shutdown = (server: Server, signal: string): void => {
  logger.info({ signal }, "Shutting down the server");

  const timer: NodeJS.Timeout = setTimeout(() => {
    logger.error("Shutdown timed out, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  timer.unref();

  server.close(async (serverError?: Error) => {
    try {
      await closeDatabase();
      if (serverError !== undefined) {
        throw serverError;
      }
      logger.info("Server closed");
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, "Error during shutdown");
      process.exit(1);
    }
  });
};

const startServer = async (): Promise<void> => {
  try {
    const isDatabaseUp: boolean = await checkDatabaseConnection();
    if (!isDatabaseUp) {
      throw new Error("Could not connect to the database");
    }

    const server: Server = app.listen(env.port, () => {
      logger.info({ port: env.port }, "Server is running");
    });

    const signals: NodeJS.Signals[] = ["SIGINT", "SIGTERM"];
    for (const signal of signals) {
      process.on(signal, () => shutdown(server, signal));
    }
  } catch (error) {
    logger.fatal({ err: error }, "Failed to start the server");
    process.exit(1);
  }
};

void startServer();
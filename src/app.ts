import express from "express";
import cors from "cors";
import helmet from "helmet";

import requestLogger from "./shared/request-logger.js";
import errorHandler from "./shared/error-handler.js";
import apiRouter from "./routes/index.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use(requestLogger);

// Root health check
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "VoxGuard AI backend is running",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// Development-only error test
if (process.env.NODE_ENV !== "production") {
  app.get("/test-error", (_req, _res, next) => {
    next(new Error("VoxGuard AI test error"));
  });
}

// Versioned API
app.use("/api/v1", apiRouter);

// Unknown routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Centralized error handler
app.use(errorHandler);

export default app;
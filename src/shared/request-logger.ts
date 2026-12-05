import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import logger from "./logger.js";

const requestLogger: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const startTime = process.hrtime.bigint();

  res.setHeader("X-Request-ID", requestId);

  res.on("finish", () => {
    const durationMs =
      Number(process.hrtime.bigint() - startTime) / 1_000_000;

    logger.info({
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    }, "HTTP request completed");
  });

  next();
};

export default requestLogger;
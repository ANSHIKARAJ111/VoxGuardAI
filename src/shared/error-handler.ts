import type { ErrorRequestHandler } from "express";
import logger from "./logger.js";

const errorHandler: ErrorRequestHandler = (
  err,
  req,
  res,
  _next
) => {
  logger.error(
    {
      error: err.message,
      path: req.path,
      method: req.method,
    },
    "Request processing failed"
  );

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

export default errorHandler;
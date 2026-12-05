import { Router } from "express";
import ingestionRouter from "../modules/ingestion/ingestion.routes.js";

const router = Router();

// Version 1 health endpoint
router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    application: "VoxGuard AI",
    version: "1.0.0",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// API information
router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to VoxGuard AI API",
    version: "v1",
    availableModules: [
      "calls",
      "analysis",
      "policies",
      "risk",
      "alerts",
      "audit",
    ],
  });
});
router.use("/calls", ingestionRouter);
export default router;
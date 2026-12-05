
import { Router } from "express";
import {
  generateAlert,
  getAllAlerts,
  updateAlertStatus,
  type AlertStatus,
} from "../alerts/alert.service.js";

import { callIngestionSchema } from "./ingestion.schema.js";

import {
  saveAnalysisResult,
  getAnalysisHistory,
} from "../analysis/analysis.repository.js";

import {
  ingestCall,
  getCallById,
  getAllCalls,
} from "./ingestion.service.js";

import { analyzeCallWithContext } from "../context/analysis-orchestrator.service.js";
import logger from "../../shared/logger.js";

const router = Router();

// Get all security alerts
router.get("/alerts", (_req, res) => {
  try {
    const alerts = getAllAlerts();

    return res.status(200).json({
      success: true,
      total: alerts.length,
      data: alerts,
    });
  } catch (error) {
    logger.error({ error }, "Failed to fetch alerts");

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve security alerts",
    });
  }
});

// Acknowledge a security alert
router.patch("/alerts/:alertId/acknowledge", (req, res) => {
  try {
    const existingAlert = getAllAlerts().find(
  (item) => item.alertId === req.params.alertId
);

if (!existingAlert) {
  return res.status(404).json({
    success: false,
    message: "Alert not found",
  });
}

if (existingAlert.status === "RESOLVED") {
  return res.status(409).json({
    success: false,
    message: "Resolved alerts cannot be acknowledged",
  });
}

const alert = updateAlertStatus(
  req.params.alertId,
  "ACKNOWLEDGED"
);

if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    if (alert.status === "RESOLVED") {
      return res.status(409).json({
        success: false,
        message: "Resolved alerts cannot be acknowledged",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert acknowledged successfully",
      data: alert,
    });
  } catch (error) {
    logger.error({ error }, "Failed to acknowledge alert");

    return res.status(500).json({
      success: false,
      message: "Failed to acknowledge alert",
    });
  }
});

// Resolve a security alert
router.patch("/alerts/:alertId/resolve", (req, res) => {
  try {
    const alert = updateAlertStatus(
      req.params.alertId,
      "RESOLVED"
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert resolved successfully",
      data: alert,
    });
  } catch (error) {
    logger.error({ error }, "Failed to resolve alert");

    return res.status(500).json({
      success: false,
      message: "Failed to resolve alert",
    });
  }
});

// Submit a new voice call
router.post("/", (req, res) => {
  const validation = callIngestionSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid call data",
      errors: validation.error.issues,
    });
  }

  const call = ingestCall(validation.data);

  if (!call) {
    return res.status(409).json({
      success: false,
      message: "Call ID already exists",
    });
  }

  logger.info(
    { callId: call.callId, agentId: call.agentId },
    "New voice call ingested"
  );

  return res.status(201).json({
    success: true,
    message: "Voice call successfully ingested",
    data: call,
  });
});

// Retrieve analysis history for a call
router.get("/:callId/analysis-history", (req, res) => {
  const call = getCallById(req.params.callId);

  if (!call) {
    return res.status(404).json({
      success: false,
      message: "Call not found",
    });
  }

  const history = getAnalysisHistory(call.callId);

  return res.status(200).json({
    success: true,
    total: history.length,
    data: history,
  });
});

// Retrieve all calls
router.get("/", (_req, res) => {
  const calls = getAllCalls();

  return res.status(200).json({
    success: true,
    total: calls.length,
    data: calls,
  });
});

// Retrieve a particular call
router.get("/:callId", (req, res) => {
  const call = getCallById(req.params.callId);

  if (!call) {
    return res.status(404).json({
      success: false,
      message: "Call not found",
    });
  }

  return res.status(200).json({
    success: true,
    data: call,
  });
});

// Analyze a stored voice call
router.post("/:callId/analyze", async (req, res) => {
  const call = getCallById(req.params.callId);

  if (!call) {
    return res.status(404).json({
      success: false,
      message: "Call not found",
    });
  }

  const analysis = await analyzeCallWithContext(
    call.callId,
    call.transcript
  );

  saveAnalysisResult(analysis);

  const alert = generateAlert(analysis);

  logger.info(
    {
      callId: call.callId,
      riskLevel: analysis.riskLevel,
      contextualStatus: analysis.contextualAnalysisStatus,
    },
    "Voice call analysis completed"
  );

  return res.status(200).json({
    success: true,
    message: "Call analysis completed",
    data: {
      ...analysis,
      alert,
    },
  });
});

export default router;

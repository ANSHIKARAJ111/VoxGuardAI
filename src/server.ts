import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, () => {
  console.log(`
====================================
       VOXGUARD AI BACKEND
====================================
Server running on: http://localhost:${PORT}
Health check: http://localhost:${PORT}/health
Environment: ${process.env.NODE_ENV || "development"}
====================================
  `);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down server...");

  server.close(() => {
    console.log("VoxGuard AI server stopped.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("SIGINT received. Shutting down server...");

  server.close(() => {
    console.log("VoxGuard AI server stopped.");
    process.exit(0);
  });
});
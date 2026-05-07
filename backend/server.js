const express = require("express");
const cors = require("cors");
const { env, validateRequiredEnv } = require("../utils/env");
const { logger } = require("../utils/logger");
const healthRoutes = require("../routes/healthRoutes");
const vapiRoutes = require("../routes/vapiRoutes");
const twilioRoutes = require("../routes/twilioRoutes");
const { startNotificationWorker } = require("../services/notificationService");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/health", healthRoutes);
app.use("/webhooks/vapi", vapiRoutes);
app.use("/webhooks/twilio", twilioRoutes);

app.get("/", (_req, res) => {
  res.json({
    name: "Vicky Receptionist API",
    status: "running"
  });
});

app.get("/test", (_req, res) => {
  res.send("Vicky backend running");
});

app.use((err, _req, res, _next) => {
  logger.error("Unhandled server error", err);
  res.status(500).json({ error: "Internal server error" });
});

const missingEnv = validateRequiredEnv([
  "OPENAI_API_KEY",
  "OWNER_PHONE",
  "OWNER_WHATSAPP",
  "TWILIO_ACCOUNT_SID",
  "TWILIO_AUTH_TOKEN",
  "TWILIO_WHATSAPP_FROM",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY"
]);

if (missingEnv.length > 0) {
  logger.warn(`Missing environment variables: ${missingEnv.join(", ")}`);
}

app.listen(env.PORT, () => {
  logger.info(`Vicky server listening on port ${env.PORT}`);
  startNotificationWorker();
});

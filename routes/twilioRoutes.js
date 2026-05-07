const express = require("express");
const { logger } = require("../utils/logger");
const { markNotificationAsReadByMessageSid } = require("../services/databaseService");

const router = express.Router();

router.post("/status", async (req, res) => {
  const messageSid = req.body?.MessageSid || req.body?.SmsSid;
  const messageStatus = (req.body?.MessageStatus || req.body?.SmsStatus || "").toLowerCase();

  logger.info(`Twilio status callback: ${messageSid || "unknown"} -> ${messageStatus || "unknown"}`);

  if (messageSid && messageStatus === "read") {
    await markNotificationAsReadByMessageSid(messageSid);
  }

  res.sendStatus(200);
});

module.exports = router;

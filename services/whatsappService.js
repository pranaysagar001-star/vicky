const twilio = require("twilio");
const { env } = require("../utils/env");
const { logger } = require("../utils/logger");
const { attachMessageSidToLatestPendingNotification } = require("./databaseService");

const client = env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN
  ? twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
  : null;

async function sendWhatsAppSummary(summaryText) {
  if (!client) {
    logger.warn("Twilio is not configured. WhatsApp summary skipped.");
    return null;
  }

  const message = await client.messages.create({
    body: summaryText,
    from: env.TWILIO_WHATSAPP_FROM,
    to: env.OWNER_WHATSAPP,
    statusCallback: env.TWILIO_STATUS_CALLBACK_URL || undefined
  });

  await attachMessageSidToLatestPendingNotification(message.sid);
  logger.info(`WhatsApp summary sent: ${message.sid}`);
  return message;
}

async function sendSimpleWhatsApp(text) {
  if (!client) {
    logger.warn("Twilio is not configured. Simple WhatsApp alert skipped.");
    return null;
  }

  return client.messages.create({
    body: text,
    from: env.TWILIO_WHATSAPP_FROM,
    to: env.OWNER_WHATSAPP,
    statusCallback: env.TWILIO_STATUS_CALLBACK_URL || undefined
  });
}

async function callOwnerWithSummary(summaryText) {
  if (!client) {
    logger.warn("Twilio is not configured. Voice escalation skipped.");
    return null;
  }

  const safeText = String(summaryText).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  return client.calls.create({
    to: env.OWNER_PHONE,
    from: env.TWILIO_PHONE_NUMBER,
    twiml: `<Response><Say voice="alice">Vicky update. ${safeText}</Say></Response>`
  });
}

module.exports = {
  sendWhatsAppSummary,
  sendSimpleWhatsApp,
  callOwnerWithSummary
};

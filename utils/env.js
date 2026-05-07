const dotenv = require("dotenv");

dotenv.config({ quiet: true });

const env = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || "development",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
  OPENAI_MODEL: process.env.OPENAI_MODEL || "gpt-5.2",
  VAPI_API_KEY: process.env.VAPI_API_KEY || "",
  VAPI_ASSISTANT_ID: process.env.VAPI_ASSISTANT_ID || "",
  VAPI_WEBHOOK_SECRET: process.env.VAPI_WEBHOOK_SECRET || "",
  PUBLIC_WEBHOOK_URL: process.env.PUBLIC_WEBHOOK_URL || "",
  OWNER_NAME: process.env.OWNER_NAME || "Owner",
  OWNER_PHONE: process.env.OWNER_PHONE || "",
  OWNER_WHATSAPP: process.env.OWNER_WHATSAPP || "",
  OWNER_TIMEZONE: process.env.OWNER_TIMEZONE || "Asia/Kolkata",
  BUSINESS_START_HOUR: Number(process.env.BUSINESS_START_HOUR || 9),
  BUSINESS_END_HOUR: Number(process.env.BUSINESS_END_HOUR || 21),
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || "",
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || "",
  TWILIO_WHATSAPP_FROM: process.env.TWILIO_WHATSAPP_FROM || "",
  TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER || "",
  TWILIO_STATUS_CALLBACK_URL: process.env.TWILIO_STATUS_CALLBACK_URL || "",
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || ""
};

function validateRequiredEnv(requiredKeys) {
  return requiredKeys.filter((key) => !env[key]);
}

module.exports = {
  env,
  validateRequiredEnv
};

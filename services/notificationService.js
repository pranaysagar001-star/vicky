const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");
const { env } = require("../utils/env");
const { logger } = require("../utils/logger");
const {
  getPendingNotificationJobs,
  markNotificationEscalated
} = require("./databaseService");
const { callOwnerWithSummary } = require("./whatsappService");

dayjs.extend(utc);
dayjs.extend(timezone);

let workerStarted = false;

function isNightTime() {
  const now = dayjs().tz(env.OWNER_TIMEZONE);
  const hour = now.hour();
  return hour >= env.BUSINESS_END_HOUR || hour < env.BUSINESS_START_HOUR;
}

function buildNotificationSchedule() {
  const now = dayjs().tz(env.OWNER_TIMEZONE);

  return {
    firstFollowUpAt: now.add(1, "hour").toISOString(),
    nextMorningFollowUpAt: now.add(1, "day").hour(env.BUSINESS_START_HOUR).minute(0).second(0).millisecond(0).toISOString()
  };
}

function startNotificationWorker() {
  if (workerStarted) {
    return;
  }

  workerStarted = true;

  setInterval(async () => {
    try {
      await processPendingNotifications();
    } catch (error) {
      logger.error("Notification worker failed", error);
    }
  }, 10 * 60 * 1000);

  logger.info("Notification worker started");
}

async function processPendingNotifications() {
  const jobs = await getPendingNotificationJobs(new Date().toISOString());

  for (const job of jobs) {
    const now = dayjs().tz(env.OWNER_TIMEZONE);
    const firstFollowUpAt = dayjs(job.first_follow_up_at).tz(env.OWNER_TIMEZONE);
    const morningFollowUpAt = dayjs(job.next_morning_follow_up_at).tz(env.OWNER_TIMEZONE);

    if (
      (!job.escalation_stage || job.escalation_stage === "none") &&
      now.isAfter(firstFollowUpAt) &&
      !isNightTime()
    ) {
      await callOwnerWithSummary(job.summary_text);
      await markNotificationEscalated(job.id, "first_call_done");
      continue;
    }

    if (
      job.escalation_stage === "first_call_done" &&
      now.isAfter(morningFollowUpAt) &&
      now.hour() >= env.BUSINESS_START_HOUR
    ) {
      await callOwnerWithSummary(job.summary_text);
      await markNotificationEscalated(job.id, "completed");
    }
  }
}

module.exports = {
  isNightTime,
  buildNotificationSchedule,
  startNotificationWorker,
  processPendingNotifications
};

const { createClient } = require("@supabase/supabase-js");
const { env } = require("../utils/env");
const { logger } = require("../utils/logger");

const supabase = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

async function saveCallLog(payload) {
  if (!supabase) {
    logger.warn("Supabase is not configured. Call log not saved.");
    return null;
  }

  const { data, error } = await supabase
    .from("call_logs")
    .insert(payload)
    .select()
    .single();

  if (error) {
    logger.error("Failed to save call log", error);
    return null;
  }

  return data;
}

async function upsertCallLogByCallId(payload) {
  if (!supabase) {
    logger.warn("Supabase is not configured. Call log not saved.");
    return null;
  }

  const { data, error } = await supabase
    .from("call_logs")
    .upsert(payload, {
      onConflict: "call_id"
    })
    .select()
    .single();

  if (error) {
    logger.error("Failed to upsert call log", error);
    return null;
  }

  return data;
}

async function saveLead(payload) {
  if (!supabase) {
    logger.warn("Supabase is not configured. Lead not saved.");
    return null;
  }

  const { data, error } = await supabase
    .from("leads")
    .insert(payload)
    .select()
    .single();

  if (error) {
    logger.error("Failed to save lead", error);
    return null;
  }

  return data;
}

async function createNotificationJob(payload) {
  if (!supabase) {
    logger.warn("Supabase is not configured. Notification job not created.");
    return null;
  }

  const { data, error } = await supabase
    .from("notification_jobs")
    .insert(payload)
    .select()
    .single();

  if (error) {
    logger.error("Failed to create notification job", error);
    return null;
  }

  return data;
}

async function attachMessageSidToLatestPendingNotification(messageSid) {
  if (!supabase || !messageSid) {
    return null;
  }

  const { data: rows, error: fetchError } = await supabase
    .from("notification_jobs")
    .select("id")
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1);

  if (fetchError || !rows?.length) {
    return null;
  }

  const { error } = await supabase
    .from("notification_jobs")
    .update({ whatsapp_message_sid: messageSid })
    .eq("id", rows[0].id);

  if (error) {
    logger.error("Failed to attach message sid", error);
  }
}

async function markNotificationAsReadByMessageSid(messageSid) {
  if (!supabase || !messageSid) {
    return null;
  }

  const { error } = await supabase
    .from("notification_jobs")
    .update({
      status: "read",
      read_at: new Date().toISOString()
    })
    .eq("whatsapp_message_sid", messageSid);

  if (error) {
    logger.error("Failed to mark notification as read", error);
  }
}

async function getPendingNotificationJobs(nowIso) {
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("notification_jobs")
    .select("*")
    .eq("status", "pending")
    .or(`first_follow_up_at.lte.${nowIso},next_morning_follow_up_at.lte.${nowIso}`);

  if (error) {
    logger.error("Failed to fetch pending notification jobs", error);
    return [];
  }

  return data || [];
}

async function markNotificationEscalated(id, escalationStage) {
  if (!supabase || !id) {
    return null;
  }

  const updatePayload = {
    escalation_stage: escalationStage
  };

  if (escalationStage === "completed") {
    updatePayload.status = "completed";
    updatePayload.completed_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from("notification_jobs")
    .update(updatePayload)
    .eq("id", id);

  if (error) {
    logger.error("Failed to update notification stage", error);
  }
}

module.exports = {
  saveCallLog,
  upsertCallLogByCallId,
  saveLead,
  createNotificationJob,
  attachMessageSidToLatestPendingNotification,
  markNotificationAsReadByMessageSid,
  getPendingNotificationJobs,
  markNotificationEscalated
};

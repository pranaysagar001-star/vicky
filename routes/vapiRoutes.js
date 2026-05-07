const express = require("express");
const { logger } = require("../utils/logger");
const { buildAssistantConfig } = require("../services/vapiService");
const { analyzeCallTranscript, buildLeadSummaryText } = require("../services/openaiService");
const {
  sendWhatsAppSummary,
  callOwnerWithSummary,
  sendSimpleWhatsApp
} = require("../services/whatsappService");
const {
  saveLead,
  upsertCallLogByCallId,
  createNotificationJob
} = require("../services/databaseService");
const {
  isNightTime,
  buildNotificationSchedule
} = require("../services/notificationService");
const {
  appendFinalTranscript,
  getCombinedTranscript,
  markCallCompleted,
  isCallCompleted,
  clearCallState
} = require("../services/callStateService");

const router = express.Router();

router.post("/", async (req, res) => {
  const message = req.body?.message || {};
  const type = message.type;
  const call = message.call || {};
  const callId = call.id || "unknown";

  try {
    logWebhookEvent(type, call, message);

    if (type === "assistant-request") {
      return res.json(buildAssistantConfig());
    }

    if (type === "tool-calls") {
      return handleToolCalls(message, res);
    }

    if (type === "transcript" && message.transcriptType === "final") {
      appendFinalTranscript(callId, message.role, message.transcript);
      return res.json({ ok: true, received: "final-transcript" });
    }

    if (type === "transcript[transcriptType=\"final\"]") {
      appendFinalTranscript(callId, message.role, message.transcript);
      return res.json({ ok: true, received: "final-transcript" });
    }

    if (type === "call-started") {
      await upsertCallLogByCallId({
        call_id: call.id || null,
        caller_number: call.customer?.number || call.phoneNumber || null,
        summary: "Call started",
        action_taken: "call_started"
      });
      return res.json({ ok: true });
    }

    if (type === "end-of-call-report" || type === "call-ended") {
      if (!isCallCompleted(callId)) {
        await handlePostCall(message);
        markCallCompleted(callId);
      }

      clearCallState(callId);
      return res.json({ ok: true });
    }

    if (type === "status-update") {
      return res.json({ ok: true });
    }

    logger.info(`Received Vapi event: ${type || "unknown"}`);
    return res.json({ ok: true });
  } catch (error) {
    logger.error("Vapi webhook error", error);
    return res.status(500).json({ error: "Webhook handling failed" });
  }
});

async function handleToolCalls(message, res) {
  const toolCalls = message.toolCallList || [];
  const call = message.call || {};

  const results = [];

  for (const toolCall of toolCalls) {
    if (toolCall.name === "notify_owner_for_live_takeover") {
      const summary = toolCall.parameters?.summary || "Caller needs attention.";
      await sendSimpleWhatsApp(
        `Live call alert from Vicky\n\n${summary}\n\nCall ID: ${call.id || "unknown"}`
      );

      results.push({
        name: toolCall.name,
        toolCallId: toolCall.id,
        result: JSON.stringify({ status: "sent" })
      });
    }
  }

  return res.json({
    results
  });
}

async function handlePostCall(message) {
  const call = message.call || {};
  const callId = call.id || null;
  const transcript =
    message.artifact?.transcript ||
    message.artifact?.messages ||
    getCombinedTranscript(callId) ||
    message.summary ||
    "";

  const analysis = await analyzeCallTranscript({
    transcript,
    customerNumber: call.customer?.number || call.phoneNumber || "unknown"
  });

  const callLog = await upsertCallLogByCallId({
    call_id: callId,
    caller_number: call.customer?.number || call.phoneNumber || null,
    caller_name: analysis.name || null,
    caller_type: analysis.callerType,
    company: analysis.company || null,
    requirement: analysis.requirement || analysis.issue || null,
    issue: analysis.issue || null,
    summary: analysis.summary,
    action_taken: analysis.action,
    raw_transcript: typeof transcript === "string" ? transcript : JSON.stringify(transcript)
  });

  if (analysis.callerType === "lead") {
    await saveLead({
      call_log_id: callLog?.id || null,
      name: analysis.name,
      company: analysis.company,
      requirement: analysis.requirement,
      summary: analysis.summary,
      caller_number: call.customer?.number || call.phoneNumber || null
    });
  }

  const summaryText = buildLeadSummaryText(analysis);

  await sendWhatsAppSummary(summaryText);

  if (!isNightTime()) {
    const schedule = buildNotificationSchedule();
    await createNotificationJob({
      call_log_id: callLog?.id || null,
      summary_text: summaryText,
      status: "pending",
      first_follow_up_at: schedule.firstFollowUpAt,
      next_morning_follow_up_at: schedule.nextMorningFollowUpAt
    });
  }

  if (analysis.callerType === "personal" && analysis.shouldTransferNow) {
    await callOwnerWithSummary(`Personal caller for ${process.env.OWNER_NAME || "owner"}.`);
  }
}

function logWebhookEvent(type, call, message) {
  const header = {
    type: type || "unknown",
    callId: call?.id || null,
    caller: call?.customer?.number || call?.phoneNumber || null,
    transcriptType: message?.transcriptType || null
  };

  console.log("\n========== VAPI WEBHOOK ==========");
  console.log(JSON.stringify(header, null, 2));

  if (message?.transcript) {
    console.log(`Transcript: ${message.transcript}`);
  }

  console.log(JSON.stringify(reqSafePreview(message), null, 2));
  console.log("==================================\n");
}

function reqSafePreview(message) {
  return {
    type: message?.type || null,
    role: message?.role || null,
    status: message?.status || null,
    timestamp: message?.timestamp || null,
    summary: message?.summary || null,
    transcriptType: message?.transcriptType || null,
    artifactKeys: message?.artifact ? Object.keys(message.artifact) : [],
    toolCallCount: Array.isArray(message?.toolCallList) ? message.toolCallList.length : 0
  };
}

module.exports = router;

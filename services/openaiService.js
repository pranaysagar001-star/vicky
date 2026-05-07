const OpenAI = require("openai");
const { env } = require("../utils/env");
const { logger } = require("../utils/logger");

let client = null;

async function analyzeCallTranscript({ transcript, customerNumber }) {
  if (!env.OPENAI_API_KEY) {
    return fallbackAnalysis(transcript);
  }

  if (!client) {
    client = new OpenAI({
      apiKey: env.OPENAI_API_KEY
    });
  }

  const prompt = [
    "Analyze this receptionist call transcript and return JSON only.",
    "Classify callerType as one of: personal, lead, existing_client, spam.",
    "Return fields:",
    "{",
    '  "callerType": "personal|lead|existing_client|spam",',
    '  "name": "string or empty",',
    '  "company": "string or empty",',
    '  "requirement": "string or empty",',
    '  "issue": "string or empty",',
    '  "summary": "short summary in 2-3 lines",',
    '  "action": "transfer_to_owner|note_and_end|spam_closed|lead_captured",',
    '  "shouldTransferNow": true',
    "}",
    `Customer number: ${customerNumber}`,
    `Transcript: ${typeof transcript === "string" ? transcript : JSON.stringify(transcript)}`
  ].join("\n");

  try {
    const response = await client.responses.create({
      model: env.OPENAI_MODEL,
      input: prompt
    });

    const parsed = safeJsonParse(response.output_text);
    if (parsed) {
      return parsed;
    }

    logger.warn("OpenAI response was not valid JSON, using fallback analysis.");
    return fallbackAnalysis(transcript);
  } catch (error) {
    logger.error("OpenAI analysis failed", error);
    return fallbackAnalysis(transcript);
  }
}

function buildLeadSummaryText(analysis) {
  return [
    `Vicky Call Summary`,
    `Type: ${analysis.callerType}`,
    `Name: ${analysis.name || "Not captured"}`,
    `Company: ${analysis.company || "Not captured"}`,
    `Requirement/Issue: ${analysis.requirement || analysis.issue || "Not captured"}`,
    `Action: ${analysis.action || "noted"}`,
    "",
    `${analysis.summary || "No summary available."}`
  ].join("\n");
}

function fallbackAnalysis(transcript) {
  const text = typeof transcript === "string" ? transcript.toLowerCase() : JSON.stringify(transcript).toLowerCase();

  let callerType = "lead";
  if (text.includes("friend") || text.includes("family") || text.includes("personal")) {
    callerType = "personal";
  } else if (text.includes("invoice") || text.includes("issue") || text.includes("support")) {
    callerType = "existing_client";
  } else if (text.includes("marketing") || text.includes("loan") || text.includes("credit card")) {
    callerType = "spam";
  }

  return {
    callerType,
    name: "",
    company: "",
    requirement: "",
    issue: "",
    summary: "Transcript captured. Review manually.",
    action:
      callerType === "personal"
        ? "transfer_to_owner"
        : callerType === "existing_client"
          ? "note_and_end"
          : callerType === "spam"
            ? "spam_closed"
            : "lead_captured",
    shouldTransferNow: callerType === "personal"
  };
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch (_error) {
    return null;
  }
}

module.exports = {
  analyzeCallTranscript,
  buildLeadSummaryText
};

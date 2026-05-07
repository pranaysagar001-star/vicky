const { env } = require("../utils/env");
const { receptionistPrompt } = require("../agents/receptionistPrompt");

function buildAssistantConfig() {
  if (env.VAPI_ASSISTANT_ID) {
    return { assistantId: env.VAPI_ASSISTANT_ID };
  }

  const assistant = {
    name: "Vicky Receptionist",
    firstMessage: "Hello, this is Vicky, the receptionist. How may I help you today?",
    transcriber: {
      provider: "deepgram",
      model: "nova-2"
    },
    artifactPlan: {
      recordingEnabled: true,
      loggingEnabled: true,
      transcriptPlan: {
        enabled: true,
        assistantName: "Vicky",
        userName: "Caller"
      }
    },
    voice: {
      provider: "vapi",
      voiceId: "Elliot"
    },
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: receptionistPrompt
        }
      ],
      tools: [
        {
          type: "transferCall",
          destinations: [
            {
              type: "number",
              number: env.OWNER_PHONE,
              message: "Please stay on the line while I connect you."
            }
          ]
        },
        {
          type: "function",
          function: {
            name: "notify_owner_for_live_takeover",
            description: "Use when the owner should be alerted immediately for live listening or manual takeover.",
            parameters: {
              type: "object",
              properties: {
                summary: {
                  type: "string",
                  description: "Short live explanation for the owner."
                }
              },
              required: ["summary"]
            }
          }
        }
      ]
    }
  };

  if (env.PUBLIC_WEBHOOK_URL) {
    assistant.server = {
      url: env.PUBLIC_WEBHOOK_URL
    };
  }

  return { assistant };
}

module.exports = {
  buildAssistantConfig
};

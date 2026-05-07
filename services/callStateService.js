const finalTranscriptStore = new Map();
const completedCallStore = new Set();

function appendFinalTranscript(callId, role, transcript) {
  if (!callId || !transcript) {
    return;
  }

  const existing = finalTranscriptStore.get(callId) || [];
  existing.push({
    role: role || "unknown",
    transcript: String(transcript).trim()
  });
  finalTranscriptStore.set(callId, existing);
}

function getCombinedTranscript(callId) {
  const rows = finalTranscriptStore.get(callId) || [];
  return rows
    .map((row) => `${row.role}: ${row.transcript}`)
    .join("\n")
    .trim();
}

function markCallCompleted(callId) {
  if (callId) {
    completedCallStore.add(callId);
  }
}

function isCallCompleted(callId) {
  return callId ? completedCallStore.has(callId) : false;
}

function clearCallState(callId) {
  if (!callId) {
    return;
  }

  finalTranscriptStore.delete(callId);
  completedCallStore.delete(callId);
}

module.exports = {
  appendFinalTranscript,
  getCombinedTranscript,
  markCallCompleted,
  isCallCompleted,
  clearCallState
};

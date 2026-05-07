const logger = {
  info(message, meta) {
    log("INFO", message, meta);
  },
  warn(message, meta) {
    log("WARN", message, meta);
  },
  error(message, meta) {
    log("ERROR", message, meta);
  }
};

function log(level, message, meta) {
  const timestamp = new Date().toISOString();
  if (meta) {
    console.log(`[${timestamp}] [${level}] ${message}`, meta);
    return;
  }

  console.log(`[${timestamp}] [${level}] ${message}`);
}

module.exports = {
  logger
};

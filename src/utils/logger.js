export const logger = {
  info(scope, message, ...details) {
    console.log(`[${new Date().toISOString()}] [${scope}] ${message}`, ...details);
  },
  warn(scope, message, ...details) {
    console.warn(`[${new Date().toISOString()}] [${scope}] ${message}`, ...details);
  },
  error(scope, message, ...details) {
    console.error(`[${new Date().toISOString()}] [${scope}] ${message}`, ...details);
  }
};

import { DEFAULTS, LIMITS } from './constants.js';

function readInteger(name, fallback, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const raw = process.env[name];
  if (!raw) return fallback;

  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}.`);
  }
  return value;
}

export const ENV = Object.freeze({
  PORT: readInteger('PORT', DEFAULTS.PORT, 0, LIMITS.MAX_PORT),
  ROOM_EXPIRY_MS: readInteger('ROOM_EXPIRY_MS', DEFAULTS.ROOM_EXPIRY_MS, 1, LIMITS.MAX_TIMER_MS),
  ROOM_ID_LENGTH: readInteger('ROOM_ID_LENGTH', DEFAULTS.ROOM_ID_LENGTH),
  ROOM_PASSWORD_LENGTH: readInteger('ROOM_PASSWORD_LENGTH', DEFAULTS.ROOM_PASSWORD_LENGTH),
  HEARTBEAT_INTERVAL_MS: readInteger('HEARTBEAT_INTERVAL_MS', DEFAULTS.HEARTBEAT_INTERVAL_MS, 1, LIMITS.MAX_TIMER_MS),
  MAX_MISSED_PINGS: readInteger('MAX_MISSED_PINGS', DEFAULTS.MAX_MISSED_PINGS)
});

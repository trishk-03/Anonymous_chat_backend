import crypto from 'crypto';
import { DEFAULTS, ID_CHARACTERS } from '../config/constants.js';

/**
 * Generates a random alphanumeric room ID (uppercase, configurable length).
 * @param {number} length
 * @returns {string}
 */
export function generateRoomId(length = DEFAULTS.ROOM_ID_LENGTH) {
  const chars = ID_CHARACTERS.ROOM;
  let result = '';
  try {
    const randomBytes = crypto.randomBytes(length);
    for (let i = 0; i < length; i++) {
      result += chars[randomBytes[i] % chars.length];
    }
  } catch (err) {
    // Fallback if crypto.randomBytes fails or is unavailable
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  }
  return result;
}

/**
 * Generates a random alphanumeric room password (mixed case + digits, configurable length).
 * @param {number} length
 * @returns {string}
 */
export function generateRoomPassword(length = DEFAULTS.ROOM_PASSWORD_LENGTH) {
  const chars = ID_CHARACTERS.PASSWORD;
  let result = '';
  try {
    const randomBytes = crypto.randomBytes(length);
    for (let i = 0; i < length; i++) {
      result += chars[randomBytes[i] % chars.length];
    }
  } catch (err) {
    // Fallback
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  }
  return result;
}

/**
 * Generates a random UUID-style user/connection ID.
 * @returns {string}
 */
export function generateUserId() {
  return crypto.randomUUID();
}

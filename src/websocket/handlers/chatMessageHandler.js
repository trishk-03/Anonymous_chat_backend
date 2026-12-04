import { ERROR_CODES, ERROR_MESSAGES, LIMITS, WS_MESSAGE_TYPES } from '../../config/constants.js';
import { getRoomById } from '../../services/roomService.js';
import { broadcast, sendError } from '../../services/connectionService.js';
import { isNonEmptyString } from '../../utils/validators.js';

export function chatMessageHandler(ws, { text } = {}) {
  const { roomId, userId } = ws;
  if (!roomId || !userId) {
    sendError(ws, ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.NOT_IN_ROOM);
    return;
  }

  const room = getRoomById(roomId);
  if (!room) {
    sendError(ws, ERROR_CODES.ROOM_NOT_FOUND, ERROR_MESSAGES.CURRENT_ROOM_NOT_FOUND);
    return;
  }
  const sender = room.members.get(userId);
  if (!sender) {
    sendError(ws, ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.NOT_A_MEMBER);
    return;
  }
  if (!isNonEmptyString(text)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.TEXT_REQUIRED);
    return;
  }
  if (text.length > LIMITS.CHAT_MESSAGE_LENGTH) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.TEXT_TOO_LONG);
    return;
  }

  broadcast(room, WS_MESSAGE_TYPES.CHAT_MESSAGE, {
    userId,
    username: sender.username,
    text,
    sentAt: Date.now()
  }, userId);
}

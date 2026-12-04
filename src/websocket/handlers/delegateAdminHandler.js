import { ERROR_CODES, ERROR_MESSAGES, WS_MESSAGE_TYPES } from '../../config/constants.js';
import { getRoomById } from '../../services/roomService.js';
import { delegateAdmin } from '../../services/memberService.js';
import { broadcast, sendError } from '../../services/connectionService.js';
import { isNonEmptyString } from '../../utils/validators.js';

export function delegateAdminHandler(ws, { newAdminUserId } = {}) {
  const { roomId, userId } = ws;
  if (!roomId || !userId) {
    sendError(ws, ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.NOT_IN_ROOM);
    return;
  }
  if (!isNonEmptyString(newAdminUserId)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.NEW_ADMIN_REQUIRED);
    return;
  }

  const room = getRoomById(roomId);
  if (!room) {
    sendError(ws, ERROR_CODES.ROOM_NOT_FOUND, ERROR_MESSAGES.CURRENT_ROOM_NOT_FOUND);
    return;
  }
  if (room.adminId !== userId) {
    sendError(ws, ERROR_CODES.NOT_ADMIN, ERROR_MESSAGES.DELEGATE_NOT_ADMIN);
    return;
  }
  const trimmedNewAdminUserId = newAdminUserId.trim();
  if (!room.members.has(trimmedNewAdminUserId)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.NEW_ADMIN_NOT_MEMBER);
    return;
  }

  const newAdminMember = delegateAdmin(room, userId, trimmedNewAdminUserId);
  broadcast(room, WS_MESSAGE_TYPES.ADMIN_CHANGED, {
    newAdminUserId: trimmedNewAdminUserId,
    newAdminUsername: newAdminMember.username
  });
}

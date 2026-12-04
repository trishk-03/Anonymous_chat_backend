import { ERROR_CODES, ERROR_MESSAGES, WS_MESSAGE_TYPES } from '../../config/constants.js';
import { getRoomById } from '../../services/roomService.js';
import { addMember, getMembersList, isUsernameTaken } from '../../services/memberService.js';
import { bindConnection, broadcast, sendJSON, sendError } from '../../services/connectionService.js';
import { generateUserId } from '../../utils/idGenerator.js';
import { isNonEmptyString } from '../../utils/validators.js';

export function joinRoomHandler(ws, { roomId, password, username } = {}) {
  if (!isNonEmptyString(roomId)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.ROOM_ID_REQUIRED);
    return;
  }
  if (!isNonEmptyString(password)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.PASSWORD_REQUIRED);
    return;
  }
  if (!isNonEmptyString(username)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USERNAME_REQUIRED);
    return;
  }

  const trimmedRoomId = roomId.trim();
  const trimmedPassword = password.trim();
  const trimmedUsername = username.trim();
  const room = getRoomById(trimmedRoomId);
  if (!room) {
    sendError(ws, ERROR_CODES.ROOM_NOT_FOUND, ERROR_MESSAGES.ROOM_NOT_FOUND);
    return;
  }
  if (room.password !== trimmedPassword) {
    sendError(ws, ERROR_CODES.INVALID_PASSWORD, ERROR_MESSAGES.INVALID_PASSWORD);
    return;
  }
  if (isUsernameTaken(room, trimmedUsername)) {
    sendError(ws, ERROR_CODES.USERNAME_TAKEN, ERROR_MESSAGES.USERNAME_TAKEN);
    return;
  }

  const userId = generateUserId();
  bindConnection(ws, room.roomId, userId);
  addMember(room, {
    userId,
    username: trimmedUsername,
    ws,
    isAdmin: false,
    joinedAt: Date.now()
  });
  sendJSON(ws, WS_MESSAGE_TYPES.JOIN_SUCCESS, {
    roomId: room.roomId,
    roomName: room.roomName,
    userId,
    members: getMembersList(room),
    expiresAt: room.expiresAt
  });
  broadcast(room, WS_MESSAGE_TYPES.USER_JOINED, {
    userId,
    username: trimmedUsername
  }, userId);
}

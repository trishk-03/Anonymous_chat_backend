import { ERROR_CODES, ERROR_MESSAGES, WS_MESSAGE_TYPES } from '../../config/constants.js';
import { createRoom, isRoomNameTaken } from '../../services/roomService.js';
import { addMember } from '../../services/memberService.js';
import { bindConnection, sendJSON, sendError } from '../../services/connectionService.js';
import { generateUserId } from '../../utils/idGenerator.js';
import { isNonEmptyString } from '../../utils/validators.js';

export function createRoomHandler(ws, { roomName, username } = {}) {
  if (!isNonEmptyString(roomName)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.ROOM_NAME_REQUIRED);
    return;
  }
  if (!isNonEmptyString(username)) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USERNAME_REQUIRED);
    return;
  }

  const trimmedRoomName = roomName.trim();
  const trimmedUsername = username.trim();
  if (isRoomNameTaken(trimmedRoomName)) {
    sendError(ws, ERROR_CODES.ROOM_NAME_TAKEN, ERROR_MESSAGES.ROOM_NAME_TAKEN);
    return;
  }

  let room;
  try {
    room = createRoom({ roomName: trimmedRoomName });
  } catch (err) {
    sendError(ws, ERROR_CODES.BAD_REQUEST, err.message);
    return;
  }

  const adminId = generateUserId();
  bindConnection(ws, room.roomId, adminId);
  addMember(room, {
    userId: adminId,
    username: trimmedUsername,
    ws,
    isAdmin: true,
    joinedAt: Date.now()
  });
  sendJSON(ws, WS_MESSAGE_TYPES.ROOM_CREATED, {
    roomId: room.roomId,
    roomName: room.roomName,
    password: room.password,
    userId: adminId,
    expiresAt: room.expiresAt
  });
}

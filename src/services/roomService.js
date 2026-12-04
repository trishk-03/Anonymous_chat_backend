import { ENV } from '../config/env.js';
import { ERROR_MESSAGES, WS_MESSAGE_TYPES } from '../config/constants.js';
import { generateRoomId, generateRoomPassword } from '../utils/idGenerator.js';
import { getRoomById, getRoomByName, saveRoom, removeRoom } from '../stores/roomStore.js';
import { sendJSON, broadcast, clearConnection } from './connectionService.js';

export { getRoomById };

export function isRoomNameTaken(roomName) {
  return !!getRoomByName(roomName);
}

export function createRoom({ roomName }) {
  if (isRoomNameTaken(roomName)) {
    throw new Error(ERROR_MESSAGES.roomNameTaken(roomName));
  }

  let roomId;
  do {
    roomId = generateRoomId(ENV.ROOM_ID_LENGTH);
  } while (getRoomById(roomId));

  const password = generateRoomPassword(ENV.ROOM_PASSWORD_LENGTH);
  const createdAt = Date.now();
  const expiresAt = createdAt + ENV.ROOM_EXPIRY_MS;
  const expiryTimer = setTimeout(() => expireRoom(roomId), ENV.ROOM_EXPIRY_MS);

  return saveRoom({
    roomId,
    roomName,
    password,
    adminId: null,
    members: new Map(),
    createdAt,
    expiresAt,
    expiryTimer
  });
}

export function deleteRoom(roomId) {
  const room = getRoomById(roomId);
  if (!room) return false;

  if (room.expiryTimer) {
    clearTimeout(room.expiryTimer);
  }
  return removeRoom(roomId);
}

function expireRoom(roomId) {
  const room = getRoomById(roomId);
  if (!room) return;

  for (const member of room.members.values()) {
    if (member.ws) {
      sendJSON(member.ws, WS_MESSAGE_TYPES.ROOM_EXPIRED, { roomId });
      clearConnection(member.ws);
      member.ws.close();
    }
  }
  room.members.clear();
  deleteRoom(roomId);
}

export function deleteRoomWithNotification(room) {
  const memberSockets = broadcast(room, WS_MESSAGE_TYPES.ROOM_DELETED, { roomId: room.roomId });
  deleteRoom(room.roomId);
  for (const socket of memberSockets) {
    socket.close();
  }
}

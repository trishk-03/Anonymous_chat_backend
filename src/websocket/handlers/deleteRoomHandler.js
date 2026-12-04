import { ERROR_CODES, ERROR_MESSAGES } from '../../config/constants.js';
import { deleteRoomWithNotification, getRoomById } from '../../services/roomService.js';
import { sendError } from '../../services/connectionService.js';

export function deleteRoomHandler(ws) {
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
  if (room.adminId !== userId) {
    sendError(ws, ERROR_CODES.NOT_ADMIN, ERROR_MESSAGES.DELETE_NOT_ADMIN);
    return;
  }
  deleteRoomWithNotification(room);
}

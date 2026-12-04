import { ADMIN_CHANGE_REASONS, WS_MESSAGE_TYPES } from '../../config/constants.js';
import { deleteRoom, getRoomById } from '../../services/roomService.js';
import { removeMember } from '../../services/memberService.js';
import { broadcast, clearConnection, closeConnection } from '../../services/connectionService.js';

export function leaveRoomHandler(ws) {
  const { roomId, userId } = ws;
  if (!roomId || !userId) return;

  // Clear before closing so the close event cannot remove the member twice.
  clearConnection(ws);
  const room = getRoomById(roomId);
  if (!room) {
    closeConnection(ws);
    return;
  }
  const member = room.members.get(userId);
  if (!member) {
    closeConnection(ws);
    return;
  }

  const wasAdmin = room.adminId === userId;
  const username = member.username;
  removeMember(room, userId);

  if (wasAdmin) {
    if (room.members.size > 0) {
      const newAdmin = room.members.get(room.adminId);
      if (newAdmin) {
        broadcast(room, WS_MESSAGE_TYPES.ADMIN_CHANGED, {
          newAdminUserId: newAdmin.userId,
          newAdminUsername: newAdmin.username,
          reason: ADMIN_CHANGE_REASONS.PREVIOUS_ADMIN_LEFT
        });
      }
    } else {
      deleteRoom(roomId);
    }
  } else {
    broadcast(room, WS_MESSAGE_TYPES.USER_LEFT, { userId, username });
  }
  closeConnection(ws);
}

import { WS_MESSAGE_TYPES } from '../config/constants.js';

export function sendJSON(ws, type, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify({ type, payload }));
  }
}

export function sendError(ws, code, message) {
  sendJSON(ws, WS_MESSAGE_TYPES.ERROR, { code, message });
}

export function broadcast(room, type, payload, excludedUserId) {
  const message = JSON.stringify({ type, payload });
  const recipients = [];
  for (const member of room.members.values()) {
    if (member.userId !== excludedUserId && member.ws && member.ws.readyState === member.ws.OPEN) {
      member.ws.send(message);
      recipients.push(member.ws);
    }
  }
  return recipients;
}

export function bindConnection(ws, roomId, userId) {
  ws.userId = userId;
  ws.roomId = roomId;
}

export function clearConnection(ws) {
  ws.roomId = null;
  ws.userId = null;
}

export function closeConnection(ws) {
  if (ws.readyState === ws.OPEN) {
    ws.close();
  }
}

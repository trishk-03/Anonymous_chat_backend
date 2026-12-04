const rooms = new Map();

export function saveRoom(room) {
  rooms.set(room.roomId, room);
  return room;
}

export function getRoomById(roomId) {
  return rooms.get(roomId);
}

export function getRoomByName(roomName) {
  const lowerName = roomName.toLowerCase();
  for (const room of rooms.values()) {
    if (room.roomName.toLowerCase() === lowerName) {
      return room;
    }
  }
  return null;
}

export function removeRoom(roomId) {
  return rooms.delete(roomId);
}

export function getAllRooms() {
  return Array.from(rooms.values());
}

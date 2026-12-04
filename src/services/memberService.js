export function addMember(room, { userId, username, ws, isAdmin, joinedAt }) {
  const member = {
    userId,
    username,
    ws,
    isAdmin: !!isAdmin,
    joinedAt: joinedAt || Date.now()
  };
  room.members.set(userId, member);
  if (member.isAdmin || !room.adminId) {
    room.adminId = userId;
    member.isAdmin = true;
  }
  return member;
}

export function removeMember(room, userId) {
  if (!room.members.has(userId)) return false;
  room.members.delete(userId);

  if (room.adminId === userId) {
    room.adminId = null;
    let oldestMember = null;
    for (const member of room.members.values()) {
      if (!oldestMember || member.joinedAt < oldestMember.joinedAt) {
        oldestMember = member;
      }
    }
    if (oldestMember) {
      room.adminId = oldestMember.userId;
      oldestMember.isAdmin = true;
    }
  }
  return true;
}

export function isUsernameTaken(room, username) {
  return Array.from(room.members.values()).some(
    member => member.username.toLowerCase() === username.toLowerCase()
  );
}

export function getMembersList(room) {
  return Array.from(room.members.values()).map(member => ({
    userId: member.userId,
    username: member.username,
    isAdmin: member.isAdmin
  }));
}

export function delegateAdmin(room, userId, newAdminUserId) {
  const oldAdminMember = room.members.get(userId);
  if (oldAdminMember) {
    oldAdminMember.isAdmin = false;
  }
  const newAdminMember = room.members.get(newAdminUserId);
  newAdminMember.isAdmin = true;
  room.adminId = newAdminUserId;
  return newAdminMember;
}

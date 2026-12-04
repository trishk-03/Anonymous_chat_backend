export const DEFAULTS = Object.freeze({
  PORT: 4000,
  ROOM_EXPIRY_MS: 3 * 60 * 60 * 1000,
  ROOM_ID_LENGTH: 6,
  ROOM_PASSWORD_LENGTH: 8,
  HEARTBEAT_INTERVAL_MS: 30000,
  MAX_MISSED_PINGS: 2
});

export const LIMITS = Object.freeze({
  CHAT_MESSAGE_LENGTH: 2000,
  MAX_PORT: 65535,
  MAX_TIMER_MS: 2147483647
});

export const WS_MESSAGE_TYPES = Object.freeze({
  CREATE_ROOM: 'create_room',
  JOIN_ROOM: 'join_room',
  CHAT_MESSAGE: 'chat_message',
  LEAVE_ROOM: 'leave_room',
  DELETE_ROOM: 'delete_room',
  DELEGATE_ADMIN: 'delegate_admin',
  PONG: 'pong',
  ROOM_CREATED: 'room_created',
  JOIN_SUCCESS: 'join_success',
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  ADMIN_CHANGED: 'admin_changed',
  ROOM_DELETED: 'room_deleted',
  ROOM_EXPIRED: 'room_expired',
  PING: 'ping',
  ERROR: 'error'
});

export const WS_EVENTS = Object.freeze({
  CONNECTION: 'connection',
  MESSAGE: 'message',
  CLOSE: 'close',
  ERROR: 'error'
});

export const ERROR_CODES = Object.freeze({
  BAD_REQUEST: 'BAD_REQUEST',
  SERVER_ERROR: 'SERVER_ERROR',
  ROOM_NAME_TAKEN: 'ROOM_NAME_TAKEN',
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  USERNAME_TAKEN: 'USERNAME_TAKEN',
  UNAUTHORIZED: 'UNAUTHORIZED',
  NOT_ADMIN: 'NOT_ADMIN'
});

export const ERROR_MESSAGES = Object.freeze({
  ROOM_NAME_REQUIRED: 'Room name cannot be empty.',
  USERNAME_REQUIRED: 'Username cannot be empty.',
  ROOM_ID_REQUIRED: 'Room ID cannot be empty.',
  PASSWORD_REQUIRED: 'Password cannot be empty.',
  ROOM_NAME_TAKEN: 'Room name is already taken.',
  ROOM_NOT_FOUND: 'Room not found.',
  CURRENT_ROOM_NOT_FOUND: 'Your room was not found.',
  INVALID_PASSWORD: 'Invalid password.',
  USERNAME_TAKEN: 'Username is already taken in this room.',
  NOT_IN_ROOM: 'You are not currently in a room.',
  NOT_A_MEMBER: 'You are not a member of this room.',
  TEXT_REQUIRED: 'Message text cannot be empty.',
  TEXT_TOO_LONG: `Message text cannot exceed ${LIMITS.CHAT_MESSAGE_LENGTH} characters.`,
  DELETE_NOT_ADMIN: 'Only the room admin can delete the room.',
  DELEGATE_NOT_ADMIN: 'Only the room admin can delegate admin privileges.',
  NEW_ADMIN_REQUIRED: 'New admin user ID cannot be empty.',
  NEW_ADMIN_NOT_MEMBER: 'The specified user is not a member of this room.',
  MALFORMED_JSON: 'Malformed JSON payload.',
  INVALID_TYPE: 'Missing or invalid message type.',
  INTERNAL_ERROR: 'An internal server error occurred while processing your request.',
  unknownType: type => `Unknown message type "${type}".`,
  roomNameTaken: roomName => `Room name "${roomName}" is already taken.`
});

export const ADMIN_CHANGE_REASONS = Object.freeze({
  PREVIOUS_ADMIN_LEFT: 'previous_admin_left'
});

export const ID_CHARACTERS = Object.freeze({
  ROOM: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  PASSWORD: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
});

export const LOG_SCOPES = Object.freeze({
  SERVER: 'SERVER',
  WS: 'WS'
});

export const HTTP = Object.freeze({
  HEALTH_PATH: '/health',
  OK: 200,
  HEALTH_STATUS: 'ok'
});

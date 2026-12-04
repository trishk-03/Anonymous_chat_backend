import { ERROR_CODES, ERROR_MESSAGES, LOG_SCOPES, WS_MESSAGE_TYPES } from '../config/constants.js';
import { sendError } from '../services/connectionService.js';
import { logger } from '../utils/logger.js';
import { markAlive } from './heartbeat.js';
import { createRoomHandler } from './handlers/createRoomHandler.js';
import { joinRoomHandler } from './handlers/joinRoomHandler.js';
import { chatMessageHandler } from './handlers/chatMessageHandler.js';
import { leaveRoomHandler } from './handlers/leaveRoomHandler.js';
import { deleteRoomHandler } from './handlers/deleteRoomHandler.js';
import { delegateAdminHandler } from './handlers/delegateAdminHandler.js';

const handlers = new Map([
  [WS_MESSAGE_TYPES.CREATE_ROOM, createRoomHandler],
  [WS_MESSAGE_TYPES.JOIN_ROOM, joinRoomHandler],
  [WS_MESSAGE_TYPES.CHAT_MESSAGE, chatMessageHandler],
  [WS_MESSAGE_TYPES.LEAVE_ROOM, leaveRoomHandler],
  [WS_MESSAGE_TYPES.DELETE_ROOM, deleteRoomHandler],
  [WS_MESSAGE_TYPES.DELEGATE_ADMIN, delegateAdminHandler],
  [WS_MESSAGE_TYPES.PONG, markAlive]
]);

export function routeMessage(ws, data, connectionId) {
  try {
    let parsedMessage;
    try {
      parsedMessage = JSON.parse(data);
    } catch (err) {
      logger.warn(LOG_SCOPES.WS, `Malformed message received from connection ${connectionId}:`, err.message);
      sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.MALFORMED_JSON);
      return;
    }

    const { type, payload } = parsedMessage;
    if (!type || typeof type !== 'string') {
      logger.warn(LOG_SCOPES.WS, `Message without valid type received from connection ${connectionId}`);
      sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.INVALID_TYPE);
      return;
    }

    logger.info(LOG_SCOPES.WS, `Received message of type "${type}" from connection ${connectionId}`);
    const handler = handlers.get(type);
    if (handler) {
      handler(ws, payload);
    } else {
      logger.warn(LOG_SCOPES.WS, `Unknown message type "${type}" from connection ${connectionId}`);
      sendError(ws, ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.unknownType(type));
    }
  } catch (err) {
    logger.error(LOG_SCOPES.WS, `Unhandled error processing message from connection ${connectionId}:`, err);
    sendError(ws, ERROR_CODES.SERVER_ERROR, ERROR_MESSAGES.INTERNAL_ERROR);
  }
}

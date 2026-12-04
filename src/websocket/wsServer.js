import { WebSocketServer } from 'ws';
import { LOG_SCOPES, WS_EVENTS } from '../config/constants.js';
import { generateUserId } from '../utils/idGenerator.js';
import { logger } from '../utils/logger.js';
import { leaveRoomHandler } from './handlers/leaveRoomHandler.js';
import { markAlive, setupHeartbeat } from './heartbeat.js';
import { routeMessage } from './router.js';

export function setupWebSocketServer(httpServer) {
  const wss = new WebSocketServer({ server: httpServer });
  setupHeartbeat(wss);

  wss.on(WS_EVENTS.CONNECTION, ws => {
    const connectionId = generateUserId();
    logger.info(LOG_SCOPES.WS, `New connection established. Connection ID: ${connectionId}`);
    markAlive(ws);

    ws.on(WS_EVENTS.MESSAGE, data => routeMessage(ws, data, connectionId));
    ws.on(WS_EVENTS.CLOSE, code => {
      logger.info(LOG_SCOPES.WS, `Connection closed. Connection ID: ${connectionId} (Code: ${code})`);
      leaveRoomHandler(ws);
    });
    ws.on(WS_EVENTS.ERROR, error => {
      logger.error(LOG_SCOPES.WS, `Connection error on ${connectionId}:`, error);
    });
  });
  return wss;
}

import { ENV } from '../config/env.js';
import { LOG_SCOPES, WS_EVENTS, WS_MESSAGE_TYPES } from '../config/constants.js';
import { logger } from '../utils/logger.js';

export function markAlive(ws) {
  ws.isAlive = true;
  ws.missedPings = 0;
}

export function setupHeartbeat(wss) {
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach(ws => {
      if (!ws.isAlive) {
        ws.missedPings = (ws.missedPings || 0) + 1;
        if (ws.missedPings >= ENV.MAX_MISSED_PINGS) {
          logger.warn(LOG_SCOPES.WS, `Terminating stale socket (ID: ${ws.userId || 'unbound'}) due to ${ws.missedPings} missed pings.`);
          return ws.terminate();
        }
      }
      ws.isAlive = false;
      if (ws.readyState === ws.OPEN) {
        // The frontend expects application-level JSON, not WebSocket control frames.
        ws.send(JSON.stringify({ type: WS_MESSAGE_TYPES.PING }));
      }
    });
  }, ENV.HEARTBEAT_INTERVAL_MS);

  wss.on(WS_EVENTS.CLOSE, () => clearInterval(heartbeatInterval));
}

import express from 'express';
import http from 'http';
import { fileURLToPath } from 'url';
import { ENV, HTTP, LOG_SCOPES } from './src/config/index.js';
import { setupWebSocketServer } from './src/websocket/wsServer.js';
import { logger } from './src/utils/logger.js';

const app = express();
const server = http.createServer(app);

app.use(express.json());
app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));

app.get(HTTP.HEALTH_PATH, (req, res) => {
  res.status(HTTP.OK).json({
    status: HTTP.HEALTH_STATUS,
    uptime: process.uptime()
  });
});

setupWebSocketServer(server);

server.listen(ENV.PORT, () => {
  logger.info(LOG_SCOPES.SERVER, `Anonymous Chat Backend is listening on port ${ENV.PORT}`);
  logger.info(LOG_SCOPES.SERVER, `Health check URL: http://localhost:${ENV.PORT}${HTTP.HEALTH_PATH}`);
});

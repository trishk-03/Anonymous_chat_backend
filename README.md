# Anonymous Chat App - Backend

An ephemeral, real-time anonymous chat backend built with **Node.js**, **Express**, and **WebSocket (`ws`)**.

Rooms are kept entirely in-memory with automatic expiration timers and admin succession. **Chat messages are non-persistent**, existing only in memory for the duration of the broadcast relay.

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v20.6.0 or higher; the container uses Node.js 24)
* **npm**

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` in the repository root:

```powershell
Copy-Item .env.example .env
```

```env
PORT=4000
ROOM_EXPIRY_MS=10800000
ROOM_ID_LENGTH=6
ROOM_PASSWORD_LENGTH=8
HEARTBEAT_INTERVAL_MS=30000
MAX_MISSED_PINGS=2
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP & WebSocket server port | `4000` |
| `ROOM_EXPIRY_MS` | Auto-expiry timer for rooms (ms) | `10800000` (3 hours) |
| `ROOM_ID_LENGTH` | Character length of generated room IDs | `6` |
| `ROOM_PASSWORD_LENGTH` | Character length of generated room passwords | `8` |
| `HEARTBEAT_INTERVAL_MS` | Server ping interval (ms) | `30000` (30s) |
| `MAX_MISSED_PINGS` | Consecutive missed pongs before disconnect | `2` |

Configuration is read once by `src/config/env.js`. Unset or empty values use
the defaults in `src/config/constants.js`. Configured values must be decimal
integers: `PORT` accepts 0-65535 (0 requests an ephemeral port), durations accept
1-2147483647 milliseconds, and ID lengths and missed-ping counts must be positive
safe integers. Invalid configuration stops startup with the variable name and
allowed range instead of starting with an invalid timer or port.

### Running the Server

* **Production mode:**
  ```bash
  npm start
  ```
* **Development mode (watch mode):**
  ```bash
  npm run dev
  ```

The entry point is `server.js`. The frontend stays in `public` and is served at
`http://localhost:4000`; `/health` retains its existing response. Static asset
paths are resolved relative to the entry point, so they also work when Node is
started from another working directory. npm scripts still load the root `.env`;
containers receive their configuration through environment variables instead.

---

## Architecture

```text
.
|-- server.js
|-- src/
|   |-- config/
|   |   |-- env.js
|   |   |-- constants.js
|   |   `-- index.js
|   |-- websocket/
|   |   |-- wsServer.js
|   |   |-- router.js
|   |   |-- heartbeat.js
|   |   `-- handlers/
|   |       |-- createRoomHandler.js
|   |       |-- joinRoomHandler.js
|   |       |-- chatMessageHandler.js
|   |       |-- leaveRoomHandler.js
|   |       |-- deleteRoomHandler.js
|   |       `-- delegateAdminHandler.js
|   |-- services/
|   |   |-- roomService.js
|   |   |-- memberService.js
|   |   `-- connectionService.js
|   |-- stores/
|   |   `-- roomStore.js
|   `-- utils/
|       |-- idGenerator.js
|       |-- logger.js
|       `-- validators.js
|-- public/
|-- Dockerfile
|-- docker-compose.yml
|-- .dockerignore
|-- .env.example
`-- package.json
```

### Responsibilities and file moves

| Module | Responsibility |
| :--- | :--- |
| `server.js` (formerly `src/server.js`) | Compose Express, static serving, health endpoint, HTTP server and WebSocket startup. |
| `src/config/` (replaces `src/config.js`) | Read and validate environment settings; centralize protocol types, events, errors, limits and defaults; expose configuration exports. |
| `src/websocket/wsServer.js` (formerly `src/wsServer.js`) | Attach connection, message, close and error listeners. |
| `src/websocket/router.js` | Parse messages, preserve existing error handling, and dispatch through a message-type Map. |
| `src/websocket/heartbeat.js` | Preserve JSON ping/pong tracking, missed-ping termination and interval cleanup. |
| `src/websocket/handlers/` (from `src/rooms/roomManager.js`) | One handler per existing operation, retaining validation order, authorization checks and response shapes. |
| `src/services/roomService.js` | Create room IDs/passwords, manage expiry timers, and coordinate room expiry/deletion notifications and socket cleanup. |
| `src/services/memberService.js` | Add/remove members, detect duplicate usernames, list members, delegate admin and select the oldest remaining member on admin departure. |
| `src/services/connectionService.js` | Shared JSON/error sending, room broadcasts, socket membership references and connection closing. |
| `src/stores/roomStore.js` (from `src/rooms/roomStore.js`) | Own the process-local Map and named room storage/query operations. |
| `src/utils/` | Retain ID generation; share existing timestamped console logging and non-empty-string validation. |
| `public/` | Existing frontend, unchanged. |

The old entry point, configuration module, WebSocket module and `src/rooms`
implementations are removed rather than retained as compatibility wrappers.
No connection store duplicates `wss.clients`; no unused repository, model,
generic-helper, or future-integration modules are introduced.

### Compatibility and future integration

The WebSocket URL, message names, JSON payloads, errors, recipient selection,
2000-character message limit and non-persistent chat relay are unchanged.
Explicit leave still closes the connection. Heartbeats remain JSON messages
(`{"type":"ping"}`), not native WebSocket ping frames. Admin succession still
selects the earliest `joinedAt`, preserving insertion order for ties.

Storage access is isolated from WebSocket routing. A future PostgreSQL adapter
would require asynchronous storage operations and a decision about which data
should persist; current room objects contain Maps, timers and live sockets and
cannot simply be serialized into database rows. A future Redis integration
would need shared room/presence state, atomic membership/admin transitions,
expiry coordination and cross-instance event delivery. Local sockets remain
local even when metadata is shared. These are integration boundaries, not
implemented adapters.

**Run one backend process/replica today.** Multiple Node workers, PM2 cluster
mode or multiple containers behind a load balancer would have independent
rooms. Sticky sessions alone do not ensure that different members reach the
same room owner. Room-name/username scans and synchronous per-room fan-out are
also unchanged; measure them before selecting new storage or delivery designs.
No PostgreSQL, Redis, authentication, signaling, proxy or process manager is
implemented by this refactor.

## Docker

Build and run the backend and existing frontend together:

```bash
docker compose up --build -d
docker compose logs -f backend
docker compose down
```

Compose contains only the backend service. It reads optional root `.env`
settings and passes empty values through to the application's central defaults
when they are absent. `PORT` controls both
the published and container port; use a nonzero port for Compose. No data
volumes are needed: restarting the backend intentionally loses all rooms.

The Alpine-based image installs only locked production dependencies, runs as
the non-root `node` user, excludes local secrets and development artifacts, and
uses the existing `/health` endpoint for its health check. Compose adds a
read-only root filesystem, drops Linux capabilities, disables privilege
escalation and enables an init process. Production deployments still need
platform-specific TLS, resource sizing, monitoring and lifecycle policies;
these files do not implement distributed operation or connection draining.

---

## 📡 WebSocket API Reference

Connect to the WebSocket server at: `ws://localhost:<PORT>` (e.g. `ws://localhost:4000`).

Messages are JSON objects containing a `type` string field and usually a
`payload` object. The server heartbeat is exactly `{"type":"ping"}` without a
payload; clients respond with `{"type":"pong","payload":{}}`.

### Client -> Server Messages

| Message Type | Access | Description | Example Payload |
| :--- | :--- | :--- | :--- |
| `create_room` | Public | Creates a new room and joins as Admin | `{ "roomName": "Lounge", "username": "Alice" }` |
| `join_room` | Public | Joins an existing room with ID & password | `{ "roomId": "X7K9P2", "password": "a1b2c3d4", "username": "Bob" }` |
| `chat_message` | Member | Relays a message to other members in room (max 2000 chars) | `{ "text": "Hello everyone!" }` |
| `leave_room` | Member | Leaves the room gracefully | `{}` |
| `delete_room` | Admin Only | Deletes room, closes all sockets, clears timer | `{}` |
| `delegate_admin` | Admin Only | Transfers room admin status to another member | `{ "newAdminUserId": "usr_987654" }` |
| `pong` | Member | Response to server `{ type: "ping" }` heartbeat | `{}` |

---

### Server -> Client Messages

| Message Type | Recipient | Description | Example Payload |
| :--- | :--- | :--- | :--- |
| `room_created` | Creator | Returned when room creation succeeds | `{ "roomId": "X7K9P2", "roomName": "Lounge", "password": "a1b2c3d4", "userId": "usr_123", "expiresAt": 1740590000000 }` |
| `join_success` | Joiner | Returned when joining room succeeds | `{ "roomId": "X7K9P2", "roomName": "Lounge", "userId": "usr_456", "members": [{"userId": "usr_123", "username": "Alice", "isAdmin": true}, {"userId": "usr_456", "username": "Bob", "isAdmin": false}], "expiresAt": 1740590000000 }` |
| `user_joined` | Other Members | Broadcast when a new user joins | `{ "userId": "usr_456", "username": "Bob" }` |
| `chat_message` | Other Members | Broadcast when a member sends a chat message | `{ "userId": "usr_123", "username": "Alice", "text": "Hello everyone!", "sentAt": 1740586000000 }` |
| `user_left` | Other Members | Broadcast when a non-admin user leaves or drops connection | `{ "userId": "usr_456", "username": "Bob" }` |
| `admin_changed` | All Members | Broadcast when admin changes (delegation or admin left) | `{ "newAdminUserId": "usr_456", "newAdminUsername": "Bob", "reason": "previous_admin_left" }` *(reason is optional)* |
| `room_deleted` | All Members | Broadcast when admin explicitly deletes room | `{ "roomId": "X7K9P2" }` |
| `room_expired` | All Members | Broadcast when room auto-expiry timer fires | `{ "roomId": "X7K9P2" }` |
| `ping` | Connection | Sent every 30s by server for heartbeat check | `{}` |
| `error` | Connection | Sent on invalid action or error | `{ "code": "NOT_ADMIN", "message": "Only the room admin can delete the room." }` |

---

## 🔒 Security & Data Privacy

* **In-Memory Store:** Active rooms are kept in JS Maps without database persistence.
* **Non-Persistent Messaging:** Chat messages are never saved to disk or logged to files. They exist in RAM only for the instant duration of the broadcast loop.
* **Auto-Dereferencing:** When rooms expire or members disconnect, all socket references, map keys, and timers are deleted to ensure memory is released.

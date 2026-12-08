# Anonymous Chat Backend

A real-time anonymous chat application built with Node.js, Express and
WebSocket (`ws`). The same server hosts the browser interface and the
WebSocket API.

- Create password-protected rooms and join with a username.
- Relay messages to other room members without storing chat history.
- Automatically expire rooms and transfer admin privileges when an admin leaves.
- Monitor connections with application-level heartbeats.

> **Important:** Rooms and membership live in process memory. Restarting or
> redeploying the server disconnects users and deletes all rooms. Run a single
> backend replica; separate processes do not share room state.

## Getting started

### Prerequisites

- Node.js 20.6 or later and npm (the Docker image uses Node.js 24).
- Docker and the Docker Compose plugin, if running in a container.

### Run locally

1. Install the locked dependencies:

   ```bash
   npm ci
   ```

2. Create `.env` from the example file in the repository root:

   ```bash
   cp .env.example .env
   ```

   On PowerShell, use `Copy-Item .env.example .env` instead. Edit `.env` as
   needed; do not commit it.

3. Start the server:

   ```bash
   npm start
   ```

   For automatic restarts while developing, use `npm run dev`. Both scripts
   load `.env` and must be run from the project directory.

4. Open `http://localhost:4000` (or your configured port). Check
   `http://localhost:4000/health` for a response like:

   ```json
   { "status": "ok", "uptime": 12.34 }
   ```

The `uptime` value is the Node.js process uptime in seconds. There is currently
no automated test suite; `npm test` is a placeholder that exits with an error.

### Configuration

The application reads configuration once at startup. Unset or empty values
use the defaults below; supplied values must be decimal integers.

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP and WebSocket listening port | `4000` |
| `ROOM_EXPIRY_MS` | Time before a room expires, in milliseconds | `10800000` (3 hours) |
| `ROOM_ID_LENGTH` | Generated room ID length | `6` |
| `ROOM_PASSWORD_LENGTH` | Generated room password length | `8` |
| `HEARTBEAT_INTERVAL_MS` | Interval between heartbeat checks, in milliseconds | `30000` (30 seconds) |
| `MAX_MISSED_PINGS` | Missed heartbeat checks before termination | `2` |

`PORT` accepts 0-65535 (0 asks Node.js for an ephemeral port); use a nonzero
port with Compose. Durations accept 1-2147483647 milliseconds. ID lengths and
missed-ping counts must be positive safe integers. Invalid values stop startup
with an error.

## Docker

Create `.env` as described above, then run:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f backend
```

Open the application and `/health` on the configured port. To stop and remove
the Compose service, run `docker compose down`. This also deletes all
in-memory rooms.

Compose requires the root `.env` file and passes its entries to the backend via
`env_file`. It also uses `PORT` to configure the published port. Shell
environment variables take precedence over `.env` when Compose interpolates
the port mapping; avoid conflicting `PORT` values. If an alternate
`--env-file` is used for interpolation, the service's `env_file: .env` still
refers to the repository's `.env`.

The image installs locked production dependencies, runs as the non-root
`node` user and checks `/health`. Compose enables an init process, a restart
policy, a read-only root filesystem, dropped capabilities and
`no-new-privileges`. A Docker health check reports health but does not by itself
restart an unhealthy container.

## EC2 deployment

The [deployment workflow](.github/workflows/deploy.yml) runs on pushes to
`main`. It connects over SSH, pulls `origin main` in the existing EC2 clone,
then runs `docker compose down` followed by `docker compose up -d --build`.

### Setup

1. Install Git, Docker and the Docker Compose plugin on EC2. Make sure the SSH
   user can use `sudo docker` without an interactive password and can pull
   the repository.
2. Keep the repository checked out on `main` at
   `/home/ubuntu/ghostRoom_backend/Anonymous_chat_backend`. The workflow uses
   this exact path; update the workflow if your clone is elsewhere.
3. Create `.env` in that clone, set the desired values, restrict file access
   and keep it out of Git. The workflow supplies this file for Compose
   interpolation and the service loads it as its environment.
4. Add these repository secrets under **Settings > Secrets and variables >
   Actions**:

   | Secret | Value |
   | :--- | :--- |
   | `EC2_HOST` | Reachable EC2 hostname or IP address |
   | `EC2_USER` | SSH username |
   | `EC2_SSH_KEY` | Private key for that SSH user |

5. Commit and push the workflow and application changes to `main`. Inspect
   the run under the repository's **Actions** tab.

The workflow stops the Compose service **before** building the new image, so a
failed build can cause downtime. It does not verify health, automatically roll
back, serialize concurrent deployments or verify the SSH host key. A container
started outside Compose is not removed by `docker compose down` and can
conflict with the published port; plan a one-time migration if applicable.
Set up TLS/WSS, appropriate EC2 network restrictions, monitoring and a
recovery procedure before exposing the service publicly.

For troubleshooting, inspect the Actions run, then on EC2 run:

```bash
cd /home/ubuntu/ghostRoom_backend/Anonymous_chat_backend
sudo docker compose --env-file .env ps
sudo docker compose --env-file .env logs --tail=100 backend
```

Do not print `.env` or expanded Compose configuration in logs.

## Architecture

| Path | Responsibility |
| :--- | :--- |
| `server.js` | HTTP server, static frontend, health endpoint and WebSocket setup |
| `src/config/` | Configuration, defaults, protocol constants and validation |
| `src/websocket/` | Connection handling, routing, heartbeat and message handlers |
| `src/services/` | Room lifecycle, membership and message delivery |
| `src/stores/` | In-memory room storage |
| `src/utils/` | ID generation, logging and validation helpers |
| `public/` | Browser interface |

Scaling beyond one process would require shared room and membership state,
cross-instance delivery and coordinated expiry; sticky sessions alone do not
ensure all members of a room reach the same process.

## WebSocket API

Connect to `ws://localhost:4000` locally, replacing the port as needed. Use
`wss://` when connecting through an HTTPS endpoint configured for WebSocket
upgrades.

Messages are JSON objects with a `type` and, for most messages, a `payload`.
For example, send:

```json
{"type":"create_room","payload":{"roomName":"Lounge","username":"Alice"}}
```

The creator receives `room_created` with the room ID, password and their user
ID. Share the room ID and password with another user, who can send
`join_room` on a separate connection. The server heartbeat is exactly
`{"type":"ping"}` with no payload; clients should respond with
`{"type":"pong","payload":{}}`.

The IDs and timestamps in the examples below are illustrative; use values
received from the server when sending subsequent messages.

### Client -> Server Messages

| Message Type | Access | Description | Example Payload |
| :--- | :--- | :--- | :--- |
| `create_room` | Public | Creates a new room and joins as Admin | `{ "roomName": "Lounge", "username": "Alice" }` |
| `join_room` | Public | Joins an existing room with ID & password | `{ "roomId": "X7K9P2", "password": "a1b2c3d4", "username": "Bob" }` |
| `chat_message` | Member | Relays a message to other members in the room (maximum 2000 UTF-16 code units) | `{ "text": "Hello everyone!" }` |
| `leave_room` | Member | Leaves the room and closes the connection | `{}` |
| `delete_room` | Admin Only | Deletes room, closes all sockets, clears timer | `{}` |
| `delegate_admin` | Admin Only | Transfers room admin status to another member | `{ "newAdminUserId": "usr_987654" }` |
| `pong` | Connection | Response to the server's `ping` heartbeat | `{}` |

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
| `ping` | Connection | Sent at the configured heartbeat interval; no payload | None |
| `error` | Connection | Sent on invalid action or error | `{ "code": "NOT_ADMIN", "message": "Only the room admin can delete the room." }` |

---

## Security and privacy

- Rooms, passwords and membership are stored in memory. The application does
  not persist chat messages, but clients, proxies or infrastructure may log or
  retain data independently.
- Room passwords control joining a room; there are no user accounts or
  end-to-end encryption. The server can read messages.
- HTTP and WebSocket traffic are not encrypted by the application itself.
  Use HTTPS/WSS termination when deploying over a network.
- Before public deployment, consider authentication requirements, connection
  and message limits, rate limiting, monitoring and incident recovery.

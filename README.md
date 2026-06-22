# Realtime Chat Application
### Node.js · Express · MongoDB · Socket.io · Mocha/Chai

A full-stack chat application built to demonstrate the Node.js ecosystem end to end: server architecture, database integration, real-time bidirectional communication, and automated testing. Users register/log in, send messages in real time, and see persisted chat history on reload.

---

## 1. Why Node.js: a quick architecture note

Node.js runs on a **single-threaded event loop** backed by libuv. Instead of spawning a thread per connection (like traditional Apache-style servers), it handles thousands of concurrent connections on one thread by delegating I/O (DB queries, file reads, network calls) to the system and resuming via callbacks/promises when the work completes. This is exactly why Node is a natural fit for a chat app: the server spends almost all its time waiting on I/O (DB writes, socket messages), not doing CPU work, so a single event loop can comfortably juggle many simultaneous chat connections without the overhead of thread-per-connection models.

**Express.js** sits on top of Node's raw `http` module and gives us routing, middleware composition, and request/response helpers — without it, we'd be manually parsing URLs and writing routing logic by hand.

**Socket.io** layers a persistent, bidirectional channel on top of (and as a fallback, separate from) HTTP, using WebSockets where available and falling back to long-polling otherwise. This is what makes "real-time" possible — HTTP alone is request/response only; it can't push a new message to a client without the client asking for it.

---

## 2. Project structure

```
chat-app/
├── server.js                # Entry point: wires Express + Socket.io + MongoDB together
├── config/
│   └── db.js                 # Mongoose connection logic
├── models/
│   ├── User.js                # Schema + bcrypt password hashing hook
│   └── Message.js             # Chat message schema (persisted history)
├── middleware/
│   └── auth.js                # JWT verification, reused by both HTTP routes and sockets
├── routes/
│   ├── authRoutes.js          # /api/auth/register, /login, /logout, /me
│   └── messageRoutes.js       # /api/messages (chat history)
├── sockets/
│   └── chatSocket.js          # All Socket.io event logic, authenticated via JWT handshake
├── public/                    # Static frontend (vanilla HTML/CSS/JS, no framework needed)
│   ├── login.html / index.html
│   ├── css/style.css
│   └── js/login.js / chat.js
├── test/
│   ├── setup.js                # Connects to a dedicated test database
│   ├── auth.test.js
│   └── message.test.js
├── .env.example
└── package.json
```

The guiding principle: **each folder has one job.** Routes only handle HTTP request/response shape. Models only define data shape and DB-level rules (like password hashing). Socket logic is isolated from Express so the real-time layer can be reasoned about independently.

---

## 3. Setup instructions

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally (`mongod`) or a free MongoDB Atlas cluster

### Steps
```bash
# 1. Clone and install
git clone <your-repo-url>
cd chat-app
npm install

# 2. Configure environment variables
cp .env.example .env
# then edit .env: set MONGO_URI, MONGO_URI_TEST, and a real JWT_SECRET

# 3. Run the app
npm start          # production-style run
# or
npm run dev         # auto-restarts on file changes (nodemon)
```

Visit `http://localhost:3000/login.html` → register a user → you're redirected into the chat. Open the same URL in a second browser (or incognito) tab, log in as a different user, and messages sync in real time between both.

---

## 4. How authentication works

- Passwords are **never stored in plaintext** — `User.js` hashes them with `bcrypt` in a `pre('save')` hook, so every code path that creates/updates a user gets hashing for free.
- On successful login/register, the server signs a **JWT** and sets it as an `httpOnly` cookie. `httpOnly` means client-side JavaScript can't read the token (mitigates XSS token theft), but the browser still sends it automatically on every request.
- HTTP routes are protected with `requireAuth` middleware (`middleware/auth.js`).
- **Socket.io connections are authenticated the same way**, via an `io.use()` handshake middleware that reads the same cookie and verifies the same JWT — so an unauthenticated client is rejected before a socket connection ever opens, not after.

---

## 5. Real-time chat flow (Socket.io)

| Event | Direction | Purpose |
|---|---|---|
| `chat message` | client → server | User sends a message |
| `chat message` | server → all clients | Broadcasts the saved message (with DB-generated timestamp) to everyone, including the sender |
| `user joined` / `user left` | server → other clients | Presence notifications |

Every incoming message is **persisted to MongoDB before being broadcast**, so chat history loaded via `GET /api/messages` always matches what was actually sent — there's no scenario where a message appears in the live chat but vanishes on refresh.

---

## 6. API reference

| Method | Route | Auth required | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create a new user, sets auth cookie |
| POST | `/api/auth/login` | No | Authenticate, sets auth cookie |
| POST | `/api/auth/logout` | No | Clears auth cookie |
| GET | `/api/auth/me` | Yes | Returns the logged-in user's username |
| GET | `/api/messages` | Yes | Returns the last 50 chat messages, oldest first |
| GET | `/health` | No | Health check |

---

## 7. Testing (Mocha + Chai)

Tests use **Mocha** as the test runner and **Chai** (with `chai-http`) for HTTP assertions, running against a **separate test database** (`MONGO_URI_TEST`) so the suite never touches real chat data.

```bash
npm test
```

Coverage includes:
- **Auth:** successful registration, duplicate-username rejection, missing-field validation, login success/failure, `/me` identity check
- **Messages:** unauthenticated access is rejected, authenticated users receive persisted history correctly

This is intentionally focused on the HTTP/auth layer, since that's where regressions are most costly (a broken auth check is a security bug, not just a UI bug). Socket.io event logic was verified manually across two simultaneous browser sessions, which is documented in the project demo.

---

## 8. What I learned

- How the Node.js event loop changes the way you reason about concurrency — no locks, no thread pools to manage, but you do have to be careful about blocking the loop with synchronous work.
- Why **stateless auth (JWT) plays nicely with WebSockets**: a session store would mean checking session state on every socket event, whereas a JWT verified once at handshake time is sufficient.
- The importance of **persisting before broadcasting** in real-time systems — broadcast-then-save risks clients seeing data that the database never actually committed.
- Separating concerns (routes vs. models vs. sockets) made the codebase much easier to test in isolation.

---

## 9. Possible next steps
- Typing indicators and read receipts
- Multiple chat rooms/channels instead of one global room
- Rate-limiting message sends to prevent spam
- Pagination for chat history instead of a fixed 50-message window

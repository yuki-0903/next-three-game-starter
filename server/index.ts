import express from "express";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { Server, type Socket } from "socket.io";
import type {
  ClientToServerEvents,
  InterServerEvents,
  PlayerId,
  RoomCode,
  RoomPayload,
  ServerErrorPayload,
  ServerToClientEvents,
  SocketData
} from "../shared/protocol";

interface RoomPlayer {
  id: PlayerId;
  socketId: string;
  connected: boolean;
}

interface Room {
  code: RoomCode;
  players: RoomPlayer[];
  createdAt: number;
  updatedAt: number;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const PORT = Number(process.env.PORT ?? 3002);
const CLIENT_ORIGINS = parseClientOrigins(process.env.CLIENT_ORIGIN);
const MAX_ROOMS = Number(process.env.MAX_ROOMS ?? 300);
const ROOM_CODE_LENGTH = 5;
const MAX_PLAYERS_PER_ROOM = 2;
const ROOM_TTL_MS = 10 * 60 * 1000;
const EMPTY_ROOM_TTL_MS = 2 * 60 * 1000;

const rooms = new Map<RoomCode, Room>();
const rateLimits = new Map<string, RateLimitBucket>();

const app = express();
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin is not allowed."));
    }
  }
});

type ServerSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

app.get("/health", (_request, response) => {
  response.json({
    ok: true,
    rooms: rooms.size,
    service: "next-three-game-socket",
    time: Date.now()
  });
});

io.on("connection", (socket) => {
  const clientKey = getClientKey(socket);

  socket.emit("server:hello", {
    socketId: socket.id,
    serverTime: Date.now()
  });

  socket.on("room:create", (_payload, ack) => {
    if (isRateLimited(`room:create:${clientKey}`, 5, 60_000)) {
      ack?.(createError("rate-limited", "Please wait before creating another room."));
      return;
    }

    cleanupRooms();

    if (rooms.size >= MAX_ROOMS) {
      ack?.(createError("server-busy", "Server is busy. Please try again later."));
      return;
    }

    if (socket.data.roomCode && socket.data.playerId) {
      ack?.(createError("already-in-room", "You are already in a room."));
      return;
    }

    const room = createRoom();
    const player = createPlayer(socket.id);
    room.players.push(player);
    rooms.set(room.code, room);
    joinSocketRoom(socket, room, player);
    ack?.(buildRoomPayload(room, player.id));
    emitRoomUpdate(room);
  });

  socket.on("room:join", (payload, ack) => {
    if (isRateLimited(`room:join:${clientKey}`, 20, 60_000)) {
      ack?.(createError("rate-limited", "Please wait before joining another room."));
      return;
    }

    const roomCode = normalizeRoomCode(payload.roomCode);

    if (isRateLimitBlocked(`room:join-fail:${clientKey}`)) {
      ack?.(createError("rate-limited", "Too many failed room attempts. Please wait."));
      return;
    }

    if (!isValidRoomCode(roomCode)) {
      markInvalidJoin(clientKey);
      ack?.(createError("invalid-room-code", "Room code is invalid."));
      return;
    }

    const room = rooms.get(roomCode);

    if (!room) {
      markInvalidJoin(clientKey);
      ack?.(createError("room-not-found", "Room was not found."));
      return;
    }

    if (room.players.length >= MAX_PLAYERS_PER_ROOM) {
      ack?.(createError("room-full", "Room is full."));
      return;
    }

    const player = createPlayer(socket.id);
    room.players.push(player);
    joinSocketRoom(socket, room, player);
    touchRoom(room);
    ack?.(buildRoomPayload(room, player.id));
    emitRoomUpdate(room);
  });

  socket.on("room:leave", (ack) => {
    const roomCode = socket.data.roomCode;
    const playerId = socket.data.playerId;

    if (!roomCode || !playerId) {
      ack?.(createError("not-in-room", "You are not in a room."));
      return;
    }

    leaveRoom(socket, roomCode, playerId);
    ack?.({ ok: true });
  });

  socket.on("input:update", () => {
    if (isRateLimited(`input:update:${socket.id}`, 45, 1_000)) {
      return;
    }

    // Add game-specific server-authoritative input handling here.
  });

  socket.on("disconnect", () => {
    const roomCode = socket.data.roomCode;
    const playerId = socket.data.playerId;

    if (!roomCode || !playerId) {
      return;
    }

    const room = rooms.get(roomCode);
    const player = room?.players.find((roomPlayer) => roomPlayer.id === playerId);

    if (room && player) {
      player.connected = false;
      touchRoom(room);
      emitRoomUpdate(room);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Socket server listening on http://localhost:${PORT}`);
});

function createRoom(): Room {
  const now = Date.now();
  return {
    code: createUniqueRoomCode(),
    players: [],
    createdAt: now,
    updatedAt: now
  };
}

function createPlayer(socketId: string): RoomPlayer {
  return {
    id: randomUUID(),
    socketId,
    connected: true
  };
}

function joinSocketRoom(socket: ServerSocket, room: Room, player: RoomPlayer) {
  socket.data.playerId = player.id;
  socket.data.roomCode = room.code;
  socket.join(room.code);
}

function leaveRoom(socket: ServerSocket, roomCode: RoomCode, playerId: PlayerId) {
  const room = rooms.get(roomCode);
  socket.leave(roomCode);
  socket.data.playerId = undefined;
  socket.data.roomCode = undefined;

  if (!room) {
    return;
  }

  room.players = room.players.filter((player) => player.id !== playerId);

  if (!room.players.length) {
    rooms.delete(room.code);
    return;
  }

  touchRoom(room);
  emitRoomUpdate(room);
}

function buildRoomPayload(room: Room, playerId: PlayerId): RoomPayload {
  return {
    roomCode: room.code,
    playerId,
    players: room.players.map((player) => ({
      id: player.id,
      connected: player.connected
    }))
  };
}

function emitRoomUpdate(room: Room) {
  room.players.forEach((player) => {
    io.to(player.socketId).emit("room:updated", buildRoomPayload(room, player.id));
  });
}

function touchRoom(room?: Room) {
  if (room) {
    room.updatedAt = Date.now();
  }
}

function cleanupRooms() {
  const now = Date.now();

  rooms.forEach((room) => {
    const ageMs = now - room.createdAt;
    const idleMs = now - room.updatedAt;
    const hasConnectedPlayer = room.players.some((player) => player.connected);

    if (!hasConnectedPlayer && idleMs >= EMPTY_ROOM_TTL_MS) {
      rooms.delete(room.code);
      return;
    }

    if (ageMs >= ROOM_TTL_MS) {
      rooms.delete(room.code);
    }
  });
}

function getClientKey(socket: ServerSocket) {
  const forwardedFor = socket.handshake.headers["x-forwarded-for"];
  const forwardedAddress = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor;
  const firstForwardedAddress = forwardedAddress?.split(",")[0]?.trim();
  return firstForwardedAddress || socket.handshake.address || socket.id;
}

function isRateLimited(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = rateLimits.get(key);

  if (!current || current.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  current.count += 1;
  return current.count > limit;
}

function isRateLimitBlocked(key: string) {
  const current = rateLimits.get(key);
  return Boolean(current && current.resetAt > Date.now() && current.count > 8);
}

function markInvalidJoin(clientKey: string) {
  isRateLimited(`room:join-fail:${clientKey}`, 8, 60_000);
}

function cleanupRateLimits() {
  const now = Date.now();

  rateLimits.forEach((bucket, key) => {
    if (bucket.resetAt <= now) {
      rateLimits.delete(key);
    }
  });
}

function createUniqueRoomCode() {
  let code = createRoomCode();

  while (rooms.has(code)) {
    code = createRoomCode();
  }

  return code;
}

function createRoomCode() {
  let code = "";

  for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
    code += Math.floor(Math.random() * 10).toString();
  }

  return code;
}

function normalizeRoomCode(roomCode: RoomCode) {
  return roomCode.trim();
}

function isValidRoomCode(roomCode: RoomCode) {
  return roomCode.length === ROOM_CODE_LENGTH && /^\d+$/.test(roomCode);
}

function createError(code: ServerErrorPayload["code"], message: string): ServerErrorPayload {
  return { code, message };
}

function parseClientOrigins(value?: string) {
  if (!value || value.trim() === "*" || value.trim() === "") {
    return "*";
  }

  return value
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

function isAllowedOrigin(origin?: string) {
  if (CLIENT_ORIGINS === "*") {
    return true;
  }

  if (!origin) {
    return true;
  }

  return CLIENT_ORIGINS.includes(normalizeOrigin(origin));
}

function normalizeOrigin(origin: string) {
  return origin.trim().replace(/\/+$/, "");
}

setInterval(cleanupRooms, 30_000);
setInterval(cleanupRateLimits, 60_000);

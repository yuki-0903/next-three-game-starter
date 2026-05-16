export type RoomCode = string;
export type PlayerId = string;

export interface ServerErrorPayload {
  code:
    | "room-not-found"
    | "room-full"
    | "invalid-room-code"
    | "not-in-room"
    | "already-in-room"
    | "rate-limited"
    | "server-busy"
    | "server-error";
  message: string;
}

export interface RoomPayload {
  roomCode: RoomCode;
  playerId: PlayerId;
  players: Array<{
    id: PlayerId;
    connected: boolean;
  }>;
}

export interface ServerHelloPayload {
  socketId: string;
  serverTime: number;
}

export interface ClientToServerEvents {
  "room:create": (payload: Record<string, never>, ack?: (response: RoomPayload | ServerErrorPayload) => void) => void;
  "room:join": (
    payload: { roomCode: RoomCode },
    ack?: (response: RoomPayload | ServerErrorPayload) => void
  ) => void;
  "room:leave": (ack?: (response: { ok: true } | ServerErrorPayload) => void) => void;
  "input:update": (payload: { direction: { x: number; y: number }; sentAt: number }) => void;
}

export interface ServerToClientEvents {
  "server:hello": (payload: ServerHelloPayload) => void;
  "room:updated": (payload: RoomPayload) => void;
  "server:error": (payload: ServerErrorPayload) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  playerId?: PlayerId;
  roomCode?: RoomCode;
}

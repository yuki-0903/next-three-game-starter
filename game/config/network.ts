export const SOCKET_PATH = "/socket.io";

export function getSocketServerUrl() {
  return process.env.NEXT_PUBLIC_SOCKET_SERVER_URL ?? "http://localhost:3002";
}

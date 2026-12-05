import { io, Socket } from 'socket.io-client';

const serverUrl = import.meta.env.VITE_SERVER_URL?.trim() || undefined;

export const socket: Socket = io(serverUrl, {
  autoConnect: true,
  transports: ['websocket', 'polling'],
});

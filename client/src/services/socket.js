import { io } from 'socket.io-client';
import { SOCKET_URL } from './config.js';
let socket = null;
export function connectSocket(token) {
  disconnectSocket();
  socket = io(SOCKET_URL, { auth: { token }, extraHeaders: { 'ngrok-skip-browser-warning': '1' } }); // auto-reconnects
  return socket;
}
export const getSocket = () => socket;
export function disconnectSocket() { socket?.disconnect(); socket = null; }

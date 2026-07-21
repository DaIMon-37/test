import { io } from "socket.io-client";

let socket = null;
let reconnectRoomCode = null; // Track room to rejoin after reconnect

export const getSocket = () => socket;

export const setReconnectRoom = (roomCode) => {
  reconnectRoomCode = roomCode;
};

export const connectSocket = (token) => {
  if (socket) {
    if (socket.connected) return socket;
    // Reconnect with new token if disconnected
    socket.auth = { token };
    socket.connect();
    return socket;
  }

  // Use VITE_SOCKET_URL for socket, fallback to window.location.origin for production
  const socketURL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

  socket = io(socketURL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 15,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    transports: ["websocket", "polling"],
  });

  socket.on("connect", () => {
    console.log("[Socket] Connected:", socket.id);
    // Auto-rejoin room if user was in one before disconnect
    if (reconnectRoomCode) {
      socket.emit("join-party", { partyCode: reconnectRoomCode });
      console.log("[Socket] Auto-rejoining room:", reconnectRoomCode);
    }
  });
  
  socket.on("disconnect", (reason) => {
    console.log("[Socket] Disconnected:", reason);
  });
  
  socket.on("connect_error", (err) => {
    console.error("[Socket] Connection error:", err.message);
  });
  
  socket.on("error", (err) => {
    console.error("[Socket] Error:", err);
  });

  return socket;
};

export const disconnectSocket = () => {
  reconnectRoomCode = null;
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

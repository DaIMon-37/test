import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getSocket } from "../services/socket";
import { useApp } from "./AppContext";

const RoomContext = createContext();

export const RoomProvider = ({ children }) => {
  const { user, token, isGuest, pushNotification } = useApp();
  
  // Room identification
  const [roomCode, setRoomCode] = useState(null);
  
  // Room state from backend (socket-driven)
  const [roomState, setRoomState] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [queue, setQueue] = useState([]);
  const [currentHostId, setCurrentHostId] = useState(null);
  const [roomLocked, setRoomLocked] = useState(false);
  
  // Loading state
  const [roomLoading, setRoomLoading] = useState(false);
  const [joined, setJoined] = useState(false);

  // Initialize room when roomCode is set
  useEffect(() => {
    if (!roomCode || !token || isGuest) return;
    
    setRoomLoading(true);
    const sock = getSocket();
    
    if (!sock) {
      console.error("[v0] Socket not available in RoomContext");
      setRoomLoading(false);
      return;
    }

    // Define socket handlers for room-specific events
    const handlers = {
      "room-state": ({ users, hostId, video, playlist, locked }) => {
        if (users) setOnlineUsers(users);
        if (hostId) setCurrentHostId(hostId);
        if (video?.url) setCurrentVideo(video.url);
        if (playlist) setQueue(playlist);
        if (locked !== undefined) setRoomLocked(locked);
        setRoomState({ users, hostId, video, playlist, locked });
        setRoomLoading(false);
        setJoined(true);
      },

      "online-users": (users) => setOnlineUsers(users),
      
      "typing-users": (users) => setTypingUsers(users),
      
      "host-changed": ({ hostId }) => setCurrentHostId(hostId),
      
      "room-locked": ({ locked }) => setRoomLocked(locked),
      
      "video-loaded": (state) => {
        if (state?.url) setCurrentVideo(state.url);
      },

      "playlist-updated": ({ playlist }) => {
        if (playlist) setQueue(playlist);
      },

      "receive-message": (msg) => {
        setChatMessages((prev) => {
          if (prev.find((m) => m.id === msg.id)) return prev;
          return [...prev, {
            id: msg.id,
            user: msg.username,
            avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${msg.username}`,
            message: msg.message,
            timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            color: "text-indigo-400",
          }];
        });
      },

      "user-joined": ({ username }) => {
        setChatMessages((prev) => [...prev, {
          id: `sys-join-${Date.now()}`,
          user: "System",
          avatar: null,
          message: `${username} joined the party`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          color: "text-green-400",
          isSystem: true,
        }]);
      },

      "user-left": ({ username }) => {
        setChatMessages((prev) => [...prev, {
          id: `sys-left-${Date.now()}`,
          user: "System",
          avatar: null,
          message: `${username} left the party`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          color: "text-red-400",
          isSystem: true,
        }]);
      },

      "moderator-assigned": ({ userId, username }) => {
        pushNotification(`${username || "A user"} is now a moderator`);
        setOnlineUsers(prev => prev.map(u => u.id === userId ? { ...u, isModerator: true } : u));
      },

      "moderator-removed": ({ userId }) => {
        setOnlineUsers(prev => prev.map(u => u.id === userId ? { ...u, isModerator: false } : u));
      },

      "muted": ({ message }) => {
        pushNotification(message || "You have been muted");
      },

      "unmuted": () => {
        pushNotification("You have been unmuted");
      },

      "kicked": ({ message }) => {
        pushNotification("You were removed from the room");
        leaveRoom();
      },

      "join-error": ({ message }) => {
        pushNotification(message);
        setRoomLoading(false);
      },
    };

    // Register all handlers
    Object.entries(handlers).forEach(([event, handler]) => sock.on(event, handler));

    // Emit join-party to get room state
    if (sock.connected) {
      sock.emit("join-party", { partyCode: roomCode });
    } else {
      sock.once("connect", () => sock.emit("join-party", { partyCode: roomCode }));
    }

    // Cleanup
    return () => {
      Object.entries(handlers).forEach(([event, handler]) => sock.off(event, handler));
    };
  }, [roomCode, token, isGuest]); // eslint-disable-line

  const leaveRoom = useCallback(() => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("leave-party", { partyCode: roomCode });
    }
    // Reset all room state
    setRoomCode(null);
    setRoomState(null);
    setOnlineUsers([]);
    setTypingUsers([]);
    setChatMessages([]);
    setCurrentVideo(null);
    setQueue([]);
    setCurrentHostId(null);
    setRoomLocked(false);
    setJoined(false);
  }, [roomCode]);

  const sendMessage = useCallback((message) => {
    const sock = getSocket();
    if (sock?.connected && roomCode && !isGuest) {
      sock.emit("send-message", { partyCode: roomCode, message });
    }
  }, [roomCode, isGuest]);

  const sendTyping = useCallback((isTyping) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit(isTyping ? "typing-start" : "typing-stop", { partyCode: roomCode });
    }
  }, [roomCode]);

  const transferHost = useCallback((newHostId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("transfer-host", { partyCode: roomCode, newHostId });
    }
  }, [roomCode]);

  const kickUser = useCallback((userId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("kick-user", { partyCode: roomCode, userId });
    }
  }, [roomCode]);

  const banUser = useCallback((userId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("ban-user", { partyCode: roomCode, userId });
    }
  }, [roomCode]);

  const muteUser = useCallback((userId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("mute-user", { partyCode: roomCode, userId });
    }
  }, [roomCode]);

  const unmuteUser = useCallback((userId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("unmute-user", { partyCode: roomCode, userId });
    }
  }, [roomCode]);

  const promoteModeratorAction = useCallback((userId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("promote-moderator", { partyCode: roomCode, userId });
    }
  }, [roomCode]);

  const removeModeratorAction = useCallback((userId) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("remove-moderator", { partyCode: roomCode, userId });
    }
  }, [roomCode]);

  const toggleRoomLock = useCallback(() => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("toggle-lock", { partyCode: roomCode });
    }
  }, [roomCode]);

  const syncPlaylist = useCallback((newQueue) => {
    setQueue(newQueue);
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("playlist-update", { partyCode: roomCode, playlist: newQueue });
    }
  }, [roomCode]);

  const addToQueue = useCallback((video) => {
    setQueue((prev) => {
      const updated = [...prev, video];
      const sock = getSocket();
      if (sock?.connected && roomCode) {
        sock.emit("playlist-add", { partyCode: roomCode, video });
      }
      return updated;
    });
  }, [roomCode]);

  const removeFromQueue = useCallback((videoId) => {
    setQueue((prev) => {
      const updated = prev.filter((v) => v.id !== videoId);
      const sock = getSocket();
      if (sock?.connected && roomCode) {
        sock.emit("playlist-remove", { partyCode: roomCode, videoId });
      }
      return updated;
    });
  }, [roomCode]);

  const clearPlaylist = useCallback(() => {
    setQueue([]);
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("playlist-clear", { partyCode: roomCode });
    }
  }, [roomCode]);

  const shufflePlaylist = useCallback(() => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("playlist-shuffle", { partyCode: roomCode });
    }
  }, [roomCode]);

  const videoStop = useCallback(() => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("video-stop", { partyCode: roomCode });
    }
  }, [roomCode]);

  const videoSpeed = useCallback((speed) => {
    const sock = getSocket();
    if (sock?.connected && roomCode) {
      sock.emit("video-speed", { partyCode: roomCode, speed });
    }
  }, [roomCode]);

  const clearChatMessages = useCallback(() => setChatMessages([]), []);

  const loadChatHistory = useCallback((messages) => {
    if (!messages || messages.length === 0) return;
    const formatted = messages.map((m) => ({
      id: m.id,
      user: m.users?.username || m.username || "Unknown",
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${m.users?.username || "User"}`,
      message: m.message,
      timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      color: "text-indigo-400",
    }));
    setChatMessages(formatted);
  }, []);

  return (
    <RoomContext.Provider value={{
      roomCode,
      setRoomCode,
      roomState,
      roomLoading,
      joined,
      leaveRoom,
      onlineUsers,
      typingUsers,
      currentHostId,
      roomLocked,
      chatMessages,
      sendMessage,
      sendTyping,
      clearChatMessages,
      loadChatHistory,
      currentVideo,
      queue,
      syncPlaylist,
      addToQueue,
      removeFromQueue,
      clearPlaylist,
      shufflePlaylist,
      transferHost,
      kickUser,
      banUser,
      muteUser,
      unmuteUser,
      promoteModeratorAction,
      removeModeratorAction,
      toggleRoomLock,
      videoStop,
      videoSpeed,
    }}>
      {children}
    </RoomContext.Provider>
  );
};

export const useRoom = () => {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error("useRoom must be used within RoomProvider");
  }
  return context;
};

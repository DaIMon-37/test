import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authAPI } from "../services/api";
import { connectSocket, disconnectSocket, getSocket } from "../services/socket";

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("coview_user")); } catch { return null; } });
  const [token, setToken] = useState(() => localStorage.getItem("coview_token"));
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem("coview_is_guest") === "true");
  const [sessionRestored, setSessionRestored] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [moodPlaylists] = useState({
    popular: [
      { id: 1, title: "Top Movies 2024", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", thumbnail: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400" },
      { id: 2, title: "Trending Now", url: "https://www.youtube.com/embed/9bZkp7q19f0", thumbnail: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400" },
      { id: 3, title: "Most Watched", url: "https://www.youtube.com/embed/kJQP7kiw5Fk", thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400" },
    ],
    chill: [
      { id: 1, title: "Relaxing Vibes", url: "https://www.youtube.com/embed/5qap5aO4i9A", thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400" },
      { id: 2, title: "Lo-Fi Beats", url: "https://www.youtube.com/embed/jfKfPfyJRdk", thumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400" },
      { id: 3, title: "Calm Cinema", url: "https://www.youtube.com/embed/2Vv-BfVoq4g", thumbnail: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400" },
    ],
    action: [
      { id: 1, title: "Epic Action", url: "https://www.youtube.com/embed/hA6hldpSTF8", thumbnail: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400" },
      { id: 2, title: "Thriller Movies", url: "https://www.youtube.com/embed/L3pk_TBkihU", thumbnail: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400" },
      { id: 3, title: "Adventure Time", url: "https://www.youtube.com/embed/tgbNymZ7vqY", thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400" },
    ],
    romance: [
      { id: 1, title: "Romantic Classics", url: "https://www.youtube.com/embed/fJ9rUzIMcZQ", thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400" },
      { id: 2, title: "Love Stories", url: "https://www.youtube.com/embed/QH2-TGUlwu4", thumbnail: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400" },
      { id: 3, title: "Date Night Movies", url: "https://www.youtube.com/embed/nfWlot6h_JM", thumbnail: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400" },
    ],
  });

  const pushNotification = useCallback((msg) => {
    const id = Date.now();
    setNotifications((prev) => [...prev.slice(-4), { id, message: msg }]);
    setTimeout(() => setNotifications((prev) => prev.filter((n) => n.id !== id)), 4000);
  }, []);

  // Restore session on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("coview_token");
    if (storedToken && !isGuest) {
      authAPI.getMe()
        .then((res) => {
          const { user: u } = res.data;
          setUser((prev) => ({
            id: u.id, name: u.username, email: u.email,
            avatar: prev?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`,
            isPremium: prev?.isPremium || false, bio: prev?.bio || "",
            joinedDate: prev?.joinedDate || new Date(u.created_at).toLocaleDateString(),
          }));
          setToken(storedToken);
        })
        .catch(() => {
          localStorage.removeItem("coview_token");
          localStorage.removeItem("coview_user");
          setToken(null); setUser(null);
        })
        .finally(() => setSessionRestored(true));
    } else {
      setSessionRestored(true);
    }
  }, []); // eslint-disable-line

  // Socket wiring
  useEffect(() => {
    if (!token || isGuest) return;
    const sock = connectSocket(token);

    const handlers = {
      "notification": ({ message }) => pushNotification(message),
      "error": ({ message }) => pushNotification(message || "An error occurred"),
    };

    Object.entries(handlers).forEach(([event, handler]) => sock.on(event, handler));
    return () => Object.entries(handlers).forEach(([event, handler]) => sock.off(event, handler));
  }, [token, isGuest]); // eslint-disable-line

  useEffect(() => {
    if (user) localStorage.setItem("coview_user", JSON.stringify(user));
    else localStorage.removeItem("coview_user");
  }, [user]);

  const login = useCallback(async (credentials) => {
    if (credentials.skipAPI) {
      const { skipAPI, ...userData } = credentials;
      setUser({ ...userData, avatar: userData.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${userData.name}` });
      setIsGuest(false);
      localStorage.setItem("coview_is_guest", "false");
      return { success: true };
    }
    try {
      const res = await authAPI.login({ email: credentials.email, password: credentials.password });
      const { token: newToken, user: u } = res.data;
      setToken(newToken);
      localStorage.setItem("coview_token", newToken);
      setUser({ id: u.id, name: u.username, email: u.email, avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`, isPremium: false, bio: "", joinedDate: new Date().toLocaleDateString() });
      setIsGuest(false);
      localStorage.setItem("coview_is_guest", "false");
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || "Login failed" };
    }
  }, []);

  const register = useCallback(async ({ fullName, email, password }) => {
    try {
      await authAPI.register({ username: fullName, email, password });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || "Registration failed" };
    }
  }, []);

  const logout = useCallback(() => {
    disconnectSocket();
    setUser(null); setToken(null); setIsGuest(false);
    localStorage.removeItem("coview_token"); localStorage.removeItem("coview_user");
    localStorage.removeItem("coview_is_guest");
  }, []);

  const loginAsGuest = useCallback(() => {
    const guestName = `Guest_${Math.floor(Math.random() * 10000)}`;
    setUser({ name: guestName, email: null, avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${guestName}`, isGuest: true, joinedDate: new Date().toLocaleDateString() });
    setIsGuest(true);
    localStorage.setItem("coview_is_guest", "true");
  }, []);



  const updateUserProfile = useCallback((updates) => {
    if (isGuest) return false;
    setUser((prev) => ({ ...prev, ...updates }));
    return true;
  }, [isGuest]);

  return (
    <AppContext.Provider value={{
      user, token, isGuest, sessionRestored,
      login, register, logout, loginAsGuest,
      notifications, pushNotification,
      moodPlaylists,
      updateUserProfile,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);

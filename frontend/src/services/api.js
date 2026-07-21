import axios from "axios";

// Use environment variable for API URL, fallback to /api for dev
const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({ 
  baseURL: API_BASE_URL,
  timeout: 15000
});

// Request interceptor: add token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("coview_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (err) => Promise.reject(err));

// Response interceptor: handle errors and token expiration
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config;
    
    // Handle 401 Unauthorized - token expired or invalid
    if (err.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        // Try to refresh the token
        const refreshRes = await axios.post(`${API_BASE_URL}/auth/refresh`, {}, {
          headers: { 
            "Authorization": `Bearer ${localStorage.getItem("coview_token")}` 
          }
        });
        
        const { token } = refreshRes.data;
        localStorage.setItem("coview_token", token);
        
        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      } catch (refreshErr) {
        // Refresh failed, clear auth and reject
        localStorage.removeItem("coview_token");
        localStorage.removeItem("coview_user");
        localStorage.removeItem("coview_is_guest");
        window.location.href = "/login";
        return Promise.reject(refreshErr);
      }
    }
    
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
};

export const partyAPI = {
  create: (data) => api.post("/party/create", data),
  join: (code) => api.post("/party/join", { code }),
  leave: (partyId) => api.post("/party/leave", { partyId }),
  getByCode: (code) => api.get(`/party/${code}`),
  getPublic: (params) => api.get("/party/public", { params }),
  updateSettings: (code, data) => api.patch(`/party/${code}/settings`, data),
  deleteParty: (code) => api.delete(`/party/${code}`),
};

export const chatAPI = {
  getHistory: (partyId) => api.get(`/chat/history/${partyId}`),
  deleteMessage: (messageId) => api.delete(`/chat/message/${messageId}`),
  getUserHistory: () => api.get("/chat/user/history"),
};

export const searchAPI = {
  youtube: (q) => api.get(`/search/youtube?q=${encodeURIComponent(q)}`),
};

export default api;

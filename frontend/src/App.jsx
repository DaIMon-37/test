import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import { RoomProvider } from "./context/RoomContext";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import GuestProfile from "./pages/GuestProfile";
import UserProfile from "./pages/UserProfile";
import Landing from "./pages/Landing";
import ViewingScreen from "./pages/ViewingScreen";
import ViewingScreenChat from "./pages/ViewingScreenChat";
import JoinParty from "./pages/JoinParty";
import AutoJoinRoom from "./pages/AutoJoinRoom";
import CreateParty from "./pages/CreateParty";
import PublicRooms from "./pages/PublicRooms";
import Premium from "./pages/Premium";
import History from "./pages/History";

const ProtectedRoute = ({ children }) => {
  const { user, sessionRestored } = useApp();
  const location = useLocation();
  if (!sessionRestored) return <div className="flex items-center justify-center h-screen"><div className="text-gray-400">Loading...</div></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/guest" element={<GuestProfile />} />
      <Route path="/rooms" element={<PublicRooms />} />
      <Route path="/premium" element={<Premium />} />
      <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
      <Route path="/create" element={<ProtectedRoute><CreateParty /></ProtectedRoute>} />
      <Route path="/join" element={<JoinParty />} />
      <Route path="/join/:partyCode" element={<AutoJoinRoom />} />
      {/* Important: /watch/chat must come before /watch/:roomCode */}
      <Route path="/watch/chat" element={<ProtectedRoute><ViewingScreenChat /></ProtectedRoute>} />
      <Route path="/watch/:roomCode/chat" element={<ProtectedRoute><ViewingScreenChat /></ProtectedRoute>} />
      <Route path="/watch/:roomCode" element={<ProtectedRoute><ViewingScreen /></ProtectedRoute>} />
      <Route path="/watch" element={<ProtectedRoute><ViewingScreen /></ProtectedRoute>} />
    </Routes>
  );
}

function App() {
  return (
    <AppProvider>
      <RoomProvider>
        <Router>
          <AppRoutes />
        </Router>
      </RoomProvider>
    </AppProvider>
  );
}

export default App;

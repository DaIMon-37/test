import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRoom } from '../context/RoomContext';
import { useApp } from '../context/AppContext';

const AutoJoinRoom = () => {
  const navigate = useNavigate();
  const { partyCode } = useParams();
  const { setRoomCode } = useRoom();
  const { user, sessionRestored } = useApp();

  useEffect(() => {
    // Wait for session to be restored before attempting join
    if (!sessionRestored) return;

    // If not logged in, redirect to login
    if (!user) {
      navigate(`/login?redirect=/join/${partyCode}`);
      return;
    }

    // Set room code which will trigger RoomContext to join via socket
    setRoomCode(partyCode);

    // Navigate to the watch page where the room will be initialized
    setTimeout(() => {
      navigate(`/watch/${partyCode}/chat`, { replace: true });
    }, 300);
  }, [partyCode, user, sessionRestored, setRoomCode, navigate]);

  return (
    <div className="flex items-center justify-center h-screen bg-[#0a0a0f] text-white">
      <div className="text-center">
        <div className="animate-spin w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-lg font-semibold">Joining room...</p>
        <p className="text-sm text-gray-400 mt-2">{partyCode}</p>
      </div>
    </div>
  );
};

export default AutoJoinRoom;

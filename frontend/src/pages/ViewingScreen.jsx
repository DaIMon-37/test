import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, MessageSquare, Theater, Bell, Plus, Film, TrendingUp, X, Heart, Sword, Coffee } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useRoom } from "../context/RoomContext";
import { getSocket } from "../services/socket";
import Modal from "../components/Modal";
import NotificationToast from "../components/NotificationToast";
import YoutubeSearchModal from "../components/YoutubeSearchModal";
import Swal from "sweetalert2";

const ViewingScreen = () => {
  const navigate = useNavigate();
  const { roomCode: paramRoomCode } = useParams();
  const { user, moodPlaylists } = useApp();
  const {
    roomCode, setRoomCode, roomLoading, joined,
    queue, addToQueue, removeFromQueue,
    currentVideo,
    onlineUsers, currentHostId,
    roomLocked, toggleRoomLock, transferHost, kickUser,
  } = useRoom();

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [showYoutubeSearch, setShowYoutubeSearch] = useState(false);
  const [showMoodPlaylist, setShowMoodPlaylist] = useState(false);
  const [showHostControls, setShowHostControls] = useState(false);
  const [selectedMood, setSelectedMood] = useState(null);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [quality, setQuality] = useState("1080p");
  const [syncStatus, setSyncStatus] = useState("synced");

  // Initialize room when component mounts with roomCode from params
  useEffect(() => {
    if (paramRoomCode && !roomCode) {
      setRoomCode(paramRoomCode);
    }
  }, [paramRoomCode, roomCode, setRoomCode]);

  const isHost = user?.id === currentHostId;

  const buildEmbedUrl = useCallback((url, playing, muted) => {
    if (!url) return "";
    const base = url.split("?")[0];
    const params = new URLSearchParams({ autoplay: playing ? "1" : "0", mute: muted ? "1" : "0", enablejsapi: "1", rel: "0", modestbranding: "1" });
    return `${base}?${params.toString()}`;
  }, []);

  useEffect(() => {
    const sock = getSocket();
    if (!sock || !roomCode) return;
    const onVideoLoaded = (state) => { if (state?.url) { setIsPlaying(state.isPlaying || false); setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 1000); } };
    const onVideoPlayed = () => { setIsPlaying(true); setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 1000); };
    const onVideoPaused = () => { setIsPlaying(false); setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 500); };
    const onVideoSeeked = () => { setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 800); };
    sock.on("video-loaded", onVideoLoaded);
    sock.on("video-played", onVideoPlayed);
    sock.on("video-paused", onVideoPaused);
    sock.on("video-seeked", onVideoSeeked);
    return () => { sock.off("video-loaded", onVideoLoaded); sock.off("video-played", onVideoPlayed); sock.off("video-paused", onVideoPaused); sock.off("video-seeked", onVideoSeeked); };
  }, [roomCode]);

  const emitVideoEvent = useCallback((event, data) => {
    const sock = getSocket();
    if (sock?.connected && roomCode && isHost) sock.emit(event, { partyCode: roomCode, ...data });
  }, [roomCode, isHost]);

  const extractYouTubeId = (url) => {
    const match = url.match(/(?:youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]{11})/);
    return match ? match[1] : null;
  };

  const handleAddVideoByUrl = () => {
    if (!newVideoUrl) { Swal.fire({ icon: "warning", title: "Missing URL", text: "Please enter a YouTube URL" }); return; }
    const videoId = extractYouTubeId(newVideoUrl);
    const embedBase = videoId ? `https://www.youtube.com/embed/${videoId}` : newVideoUrl;
    addToQueue({ id: Date.now(), title: newVideoTitle || "New Video", genre: "Custom", status: "In queue", duration: "0:00", url: embedBase, color: "from-indigo-900/40 to-purple-900/40" });
    setNewVideoUrl(""); setNewVideoTitle(""); setShowAddVideo(false);
    Swal.fire({ icon: "success", title: "Added!", text: "Video added to queue", timer: 1500, showConfirmButton: false });
  };

  const handleYoutubeSearchAdd = (video) => {
    addToQueue(video);
    setShowYoutubeSearch(false);
  };

  const playVideo = (video) => {
    const videoId = extractYouTubeId(video.url);
    const embedBase = videoId ? `https://www.youtube.com/embed/${videoId}` : video.url;
    setCurrentVideo(embedBase); setIsPlaying(true); setShowMoodPlaylist(false);
    emitVideoEvent("video-load", { provider: "youtube", source: embedBase });
  };

  const handlePlayPause = () => {
    if (!isHost) return;
    const newState = !isPlaying;
    setIsPlaying(newState);
    emitVideoEvent(newState ? "video-play" : "video-pause", { currentTime: 0 });
  };

  const handleTransferHost = (userId) => {
    Swal.fire({ title: "Transfer Host?", text: "This user will become the new host.", icon: "question", showCancelButton: true, confirmButtonColor: "#6366f1", cancelButtonColor: "#6b7280", confirmButtonText: "Transfer" })
      .then((r) => { if (r.isConfirmed) transferHost(userId); });
  };

  const handleKickUser = (userId, username) => {
    Swal.fire({ title: `Kick ${username}?`, text: "They will be removed from the room.", icon: "warning", showCancelButton: true, confirmButtonColor: "#ef4444", cancelButtonColor: "#6b7280", confirmButtonText: "Kick" })
      .then((r) => { if (r.isConfirmed) kickUser(userId); });
  };

  const toggleFullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); };

  const moodIcons = { popular: <TrendingUp className="h-5 w-5" />, chill: <Coffee className="h-5 w-5" />, action: <Sword className="h-5 w-5" />, romance: <Heart className="h-5 w-5" /> };
  const syncColors = { synced: "text-green-400", syncing: "text-yellow-400", desynced: "text-red-400" };
  const syncLabels = { synced: "Perfectly Synced", syncing: "Syncing...", desynced: "Out of Sync" };
  const syncBgColors = { synced: "bg-green-500/10 border-green-500/20", syncing: "bg-yellow-500/10 border-yellow-500/20", desynced: "bg-red-500/10 border-red-500/20" };
  const syncDotColors = { synced: "bg-green-500", syncing: "bg-yellow-500 animate-pulse", desynced: "bg-red-500" };

  const iframeSrc = buildEmbedUrl(currentVideo, isPlaying, isMuted);

  // Show loading state while joining room
  if (roomLoading) {
    return (
      <div className="h-screen bg-[#0a0b1e] text-white flex flex-col items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-lg font-semibold">Joining room...</p>
          <p className="text-sm text-gray-400 mt-2">{roomCode || "Loading"}</p>
        </div>
      </div>
    );
  }

  // Show error if not joined after loading
  if (!joined && !roomLoading) {
    return (
      <div className="h-screen bg-[#0a0b1e] text-white flex flex-col items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold text-red-400 mb-4">Failed to join room</p>
          <button onClick={() => navigate("/")} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg">Go Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0a0b1e] text-white flex flex-col overflow-hidden">
      <NotificationToast />

      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-3 bg-[#0d0e24] border-b border-[#252648]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <div>
            <span className="text-lg font-bold tracking-wide">CoView</span>
            <span className="text-[9px] text-indigo-400 font-semibold tracking-wider ml-1 block -mt-1">LIVE THEATER</span>
          </div>
        </div>

        <div className={`flex items-center gap-2 px-4 py-1.5 ${syncBgColors[syncStatus]} border rounded-full`}>
          <div className={`w-2 h-2 rounded-full ${syncDotColors[syncStatus]}`}></div>
          <span className={`text-xs font-semibold ${syncColors[syncStatus]}`}>{roomLoading ? "Joining..." : syncLabels[syncStatus]}</span>
        </div>

        <div className="flex items-center gap-4">
          {roomCode && (
            <div className="flex items-center gap-1 px-3 py-1 bg-[#13142e] border border-[#252648] rounded-lg">
              <span className="text-xs text-gray-400">Room:</span>
              <span className="text-xs font-bold text-indigo-400 font-mono">{roomCode}</span>
            </div>
          )}
          {isHost && (
            <button onClick={() => setShowHostControls(true)} className="text-yellow-400 hover:text-yellow-300 transition-colors" title="Host Controls">
              <Settings className="h-5 w-5" />
            </button>
          )}
          <button className="text-gray-400 hover:text-white transition-colors"><Bell className="h-5 w-5" /></button>
          <img onClick={() => navigate("/profile")} src={user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=User`}
            alt="Profile" className="w-9 h-9 rounded-full border-2 border-[#252648] object-cover cursor-pointer hover:border-indigo-500 transition-all" />
        </div>
      </nav>

      <div className={`flex-1 flex overflow-hidden ${isTheaterMode ? "flex-col" : ""}`}>
        {/* Video Area */}
        <div className="flex-1 relative bg-black">
          <iframe key={iframeSrc} src={iframeSrc} className="w-full h-full" frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen title="Video Player" />

          {onlineUsers.length > 0 && (
            <div className="absolute top-6 right-6 flex items-center gap-2">
              <div className="flex -space-x-2">
                {onlineUsers.slice(0, 4).map((u, idx) => (
                  <img key={idx} src={`https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`}
                    className="w-10 h-10 rounded-full border-2 border-[#0a0b1e] object-cover" title={u.username} alt={u.username} />
                ))}
              </div>
              {onlineUsers.length > 4 && (
                <div className="w-10 h-10 rounded-full bg-indigo-600 border-2 border-[#0a0b1e] flex items-center justify-center text-xs font-bold text-white">
                  +{onlineUsers.length - 4}
                </div>
              )}
            </div>
          )}

          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={handlePlayPause}
                  className={`text-white transition-colors ${!isHost ? "opacity-40 cursor-not-allowed" : "hover:text-gray-300"}`}
                  title={!isHost ? "Only the host can control playback" : ""}>
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </button>
                <button onClick={() => setIsMuted(!isMuted)} className="text-white hover:text-gray-300 transition-colors">
                  {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                {!isHost && <span className="text-xs text-gray-500 italic">Host controls playback</span>}
              </div>
              <div className="flex items-center gap-4">
                <button onClick={() => navigate(roomCode ? `/watch/${roomCode}/chat` : "/watch/chat")}
                  className="text-gray-400 hover:text-white transition-colors" title="Open Chat">
                  <MessageSquare className="h-5 w-5" />
                </button>
                <button onClick={() => setIsTheaterMode(!isTheaterMode)}
                  className={`${isTheaterMode ? "text-indigo-400" : "text-gray-400"} hover:text-white transition-colors`}>
                  <Theater className="h-5 w-5" />
                </button>
                <button onClick={() => setShowSettings(true)} className="text-gray-400 hover:text-white transition-colors">
                  <Settings className="h-5 w-5" />
                </button>
                <button onClick={toggleFullscreen} className="text-gray-400 hover:text-white transition-colors">
                  <Maximize className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        {!isTheaterMode && (
          <div className="w-80 bg-[#0d0e24] border-l border-[#252648] overflow-y-auto">
            <div className="p-6 border-b border-[#252648]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white tracking-wider">UP NEXT</h3>
                <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">{queue.length} VIDEOS</span>
              </div>
              <div className="space-y-3">
                {queue.map((video) => (
                  <div key={video.id}
                    className="flex gap-3 p-2 bg-[#13142e] border border-[#252648] rounded-lg hover:border-indigo-500/50 transition-all group">
                    <div onClick={() => isHost ? playVideo(video) : Swal.fire({ icon: "info", title: "Host Only", text: "Only the host can change the video.", timer: 1500, showConfirmButton: false })}
                      className={`w-20 h-14 rounded bg-gradient-to-br ${video.color || "from-indigo-900/40 to-purple-900/40"} flex items-center justify-center flex-shrink-0 cursor-pointer`}>
                      {video.thumbnail
                        ? <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover rounded" onError={(e) => { e.target.style.display = "none"; }} />
                        : <Film className="h-5 w-5 text-gray-400" />}
                    </div>
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => isHost ? playVideo(video) : null}>
                      <div className="text-sm font-semibold text-white truncate group-hover:text-indigo-400 transition-colors">{video.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{video.genre} • {video.status}</div>
                    </div>
                    {isHost && (
                      <button onClick={() => removeFromQueue(video.id)} className="flex-shrink-0 p-1 text-gray-600 hover:text-red-400 transition-colors self-center">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isHost && (
                <div className="flex gap-2 mt-4">
                  <button onClick={() => setShowAddVideo(true)}
                    className="flex-1 py-2.5 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-600/20 text-indigo-400 font-semibold rounded-lg transition-all flex items-center justify-center gap-2">
                    <Plus className="h-4 w-4" />URL
                  </button>
                  <button onClick={() => setShowYoutubeSearch(true)}
                    className="flex-1 py-2.5 bg-red-600/10 border border-red-500/20 hover:bg-red-600/20 text-red-400 font-semibold rounded-lg transition-all flex items-center justify-center gap-2">
                    <Plus className="h-4 w-4" />Search
                  </button>
                </div>
              )}
            </div>

            <div className="p-6">
              <h3 className="text-sm font-bold text-white tracking-wider mb-4">MOOD RECOMMENDATIONS</h3>
              <div className="grid grid-cols-2 gap-3">
                {Object.keys(moodPlaylists).map((mood) => (
                  <div key={mood} onClick={() => { setSelectedMood(mood); setShowMoodPlaylist(true); }}
                    className="aspect-square bg-[#13142e] border border-[#252648] rounded-xl p-3 hover:border-indigo-500/50 transition-all cursor-pointer flex flex-col justify-between group">
                    <div className="bg-indigo-600 w-8 h-8 rounded-lg flex items-center justify-center text-white">{moodIcons[mood]}</div>
                    <div className="bg-indigo-600 text-[10px] font-bold text-white px-2 py-1 rounded self-start uppercase">{mood}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mood Playlist Modal */}
      <Modal isOpen={showMoodPlaylist} onClose={() => setShowMoodPlaylist(false)} title={`${selectedMood?.charAt(0).toUpperCase() + selectedMood?.slice(1)} Playlist`}>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {selectedMood && moodPlaylists[selectedMood].map((video) => (
            <div key={video.id} onClick={() => playVideo(video)}
              className="flex gap-3 p-2 bg-[#0a0b1e] border border-[#252648] rounded-lg hover:border-indigo-500/50 transition-all cursor-pointer">
              <img src={video.thumbnail} alt={video.title} className="w-24 h-16 rounded object-cover" />
              <div className="flex-1">
                <div className="text-sm font-semibold text-white">{video.title}</div>
                <div className="text-xs text-indigo-400 mt-1 flex items-center gap-1"><Play className="h-3 w-3" /> Click to Play</div>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Settings Modal */}
      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="Playback Settings">
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Playback Speed</label>
            <div className="grid grid-cols-4 gap-2">
              {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                <button key={speed} onClick={() => setPlaybackSpeed(speed)}
                  className={`py-2 rounded-lg text-sm font-medium transition-all ${playbackSpeed === speed ? "bg-indigo-600 text-white" : "bg-[#0a0b1e] border border-[#252648] text-gray-400 hover:text-white"}`}>
                  {speed}x
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Quality</label>
            <div className="grid grid-cols-3 gap-2">
              {["720p", "1080p", "4K"].map((q) => (
                <button key={q} onClick={() => setQuality(q)}
                  className={`py-2 rounded-lg text-sm font-medium transition-all ${quality === q ? "bg-indigo-600 text-white" : "bg-[#0a0b1e] border border-[#252648] text-gray-400 hover:text-white"}`}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Add Video by URL Modal */}
      <Modal isOpen={showAddVideo} onClose={() => setShowAddVideo(false)} title="Add Video to Queue">
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">YouTube URL</label>
            <input type="url" value={newVideoUrl} onChange={(e) => setNewVideoUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full px-4 py-3 bg-[#0a0b1e] border border-[#252648] rounded-lg text-white placeholder-gray-600" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Title (optional)</label>
            <input type="text" value={newVideoTitle} onChange={(e) => setNewVideoTitle(e.target.value)}
              placeholder="Video title"
              className="w-full px-4 py-3 bg-[#0a0b1e] border border-[#252648] rounded-lg text-white placeholder-gray-600" />
          </div>
          <button onClick={handleAddVideoByUrl} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg">Add to Queue</button>
        </div>
      </Modal>

      {/* YouTube Search Modal */}
      <YoutubeSearchModal isOpen={showYoutubeSearch} onClose={() => setShowYoutubeSearch(false)} onAdd={handleYoutubeSearchAdd} />

      {/* Host Controls Modal */}
      <Modal isOpen={showHostControls} onClose={() => setShowHostControls(false)} title="Host Controls">
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-[#0a0b1e] border border-[#252648] rounded-lg">
            <div>
              <div className="text-sm font-semibold text-white">Room Lock</div>
              <div className="text-xs text-gray-500">Prevent new users from joining</div>
            </div>
            <button onClick={toggleRoomLock}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${roomLocked ? "bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30" : "bg-green-600/20 border border-green-500/30 text-green-400 hover:bg-green-600/30"}`}>
              {roomLocked ? "Locked" : "Unlocked"}
            </button>
          </div>

          <div>
            <div className="text-sm font-semibold text-white mb-2">Participants</div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {onlineUsers.filter((u) => u.id !== user?.id).map((u) => (
                <div key={u.id} className="flex items-center gap-3 p-2 bg-[#0a0b1e] border border-[#252648] rounded-lg">
                  <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`} className="w-8 h-8 rounded-full" alt={u.username} />
                  <span className="flex-1 text-sm text-white">{u.username}</span>
                  <button onClick={() => handleTransferHost(u.id)} className="text-xs px-2 py-1 bg-yellow-600/20 border border-yellow-500/30 text-yellow-400 hover:bg-yellow-600/30 rounded transition-all">
                    Make Host
                  </button>
                  <button onClick={() => handleKickUser(u.id, u.username)} className="text-xs px-2 py-1 bg-red-600/20 border border-red-500/30 text-red-400 hover:bg-red-600/30 rounded transition-all">
                    Kick
                  </button>
                </div>
              ))}
              {onlineUsers.filter((u) => u.id !== user?.id).length === 0 && (
                <p className="text-gray-500 text-sm text-center py-3">No other participants</p>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ViewingScreen;

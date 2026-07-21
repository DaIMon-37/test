import React, { useState, useRef, useEffect, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, MessageSquare, Theater, Bell, Send, Users, Link, Video, Mic, Keyboard, LogOut, Smile, AtSign, Trash2, ChevronDown } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { useRoom } from "../context/RoomContext";
import { getSocket } from "../services/socket";
import { chatAPI } from "../services/api";
import Modal from "../components/Modal";
import { InvitePanel, UserListPanel, RoomSettingsPanel, WebcamPanel, AudioPanel, ConnectionStatus, useKeyboardShortcuts, KeyboardShortcutsModal } from "../components/RoomPanels";
import Swal from "sweetalert2";

const EMOJIS = ["❤️","🔥","😍","👏","😂","🎉","😮","💯","🤣","😭","🙌","✨","😎","🤔","👀","💀","🫡","🥹"];

const SIDEBAR_TABS = [
  { id: 'chat',     icon: <MessageSquare className="h-4 w-4" />, label: 'Chat' },
  { id: 'users',    icon: <Users className="h-4 w-4" />,         label: 'Users' },
  { id: 'invite',   icon: <Link className="h-4 w-4" />,          label: 'Invite' },
  { id: 'settings', icon: <Settings className="h-4 w-4" />,      label: 'Settings' },
  { id: 'webcam',   icon: <Video className="h-4 w-4" />,         label: 'Webcam' },
  { id: 'audio',    icon: <Mic className="h-4 w-4" />,           label: 'Audio' },
];

const ViewingScreenChat = () => {
  const navigate = useNavigate();
  const { roomCode: paramRoomCode } = useParams();
  const { user, token } = useApp();
  const {
    roomCode, setRoomCode, joined,
    chatMessages, loadChatHistory, sendMessage, sendTyping,
    currentVideo,
    onlineUsers, currentHostId, typingUsers,
  } = useRoom();

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [quality, setQuality] = useState("1080p");
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [syncStatus, setSyncStatus] = useState("synced");
  const [connStatus, setConnStatus] = useState("connected");
  const [activeTab, setActiveTab] = useState("chat");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [localMessages, setLocalMessages] = useState([]); // for delete tracking
  const chatEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize room if needed
  useEffect(() => {
    if (paramRoomCode && !roomCode) {
      setRoomCode(paramRoomCode);
    }
  }, [paramRoomCode, roomCode, setRoomCode]);

  const isHost = user?.id === currentHostId;

  // Load chat history
  useEffect(() => {
    if (roomCode && token && joined && chatMessages.length === 0) {
      // Chat history is loaded via socket room-state event
      // If needed, can fetch from API: chatAPI.getHistory(roomCode)
    }
  }, [roomCode, token, joined]); // eslint-disable-line

  // Socket video sync
  useEffect(() => {
    const sock = getSocket();
    if (!sock || !roomCode) return;
    const onVideoLoaded = (state) => { if (state?.url) { setIsPlaying(state.isPlaying || false); setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 1000); } };
    const onVideoPlayed = () => { setIsPlaying(true); setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 1000); };
    const onVideoPaused = () => { setIsPlaying(false); setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 500); };
    const onVideoSeeked = () => { setSyncStatus("syncing"); setTimeout(() => setSyncStatus("synced"), 800); };
    const onDisconnect = () => setConnStatus("reconnecting");
    const onConnect = () => setConnStatus("connected");
    sock.on("video-loaded", onVideoLoaded);
    sock.on("video-played", onVideoPlayed);
    sock.on("video-paused", onVideoPaused);
    sock.on("video-seeked", onVideoSeeked);
    sock.on("disconnect", onDisconnect);
    sock.on("connect", onConnect);
    return () => {
      sock.off("video-loaded", onVideoLoaded); sock.off("video-played", onVideoPlayed);
      sock.off("video-paused", onVideoPaused); sock.off("video-seeked", onVideoSeeked);
      sock.off("disconnect", onDisconnect); sock.off("connect", onConnect);
    };
  }, [roomCode]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMessages]);

  const emitVideoEvent = useCallback((event, data) => {
    const sock = getSocket();
    if (sock?.connected && roomCode && isHost) sock.emit(event, { partyCode: roomCode, ...data });
  }, [roomCode, isHost]);

  const buildEmbedUrl = (url, playing, muted) => {
    if (!url) return "";
    const base = url.split("?")[0];
    const params = new URLSearchParams({ autoplay: playing ? "1" : "0", mute: muted ? "1" : "0", enablejsapi: "1", rel: "0", modestbranding: "1" });
    return `${base}?${params.toString()}`;
  };

  const handlePlayPause = useCallback(() => {
    if (!isHost) return;
    const newState = !isPlaying;
    setIsPlaying(newState);
    emitVideoEvent(newState ? "video-play" : "video-pause", { currentTime: 0 });
  }, [isPlaying, isHost, emitVideoEvent]);

  const handleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
  }, []);

  const handleMuteToggle = useCallback(() => setIsMuted(v => !v), []);

  useKeyboardShortcuts({ onPlayPause: handlePlayPause, onFullscreen: handleFullscreen, onMute: handleMuteToggle, isHost });

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim()) {
      sendMessage(newMessage.trim());
      setNewMessage("");
      sendTyping(false);
      clearTimeout(typingTimeoutRef.current);
      setShowEmojiPicker(false);
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    sendTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => sendTyping(false), 2000);
  };

  const handleEmojiClick = (emoji) => {
    setNewMessage(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handleMention = (username) => {
    setNewMessage(prev => prev + `@${username} `);
    setActiveTab('chat');
    inputRef.current?.focus();
  };

  const handleDeleteMessage = (msgId) => {
    setLocalMessages(prev => [...prev, msgId]);
  };

  const handleLeave = () => {
    Swal.fire({
      title: 'Leave Room?', text: 'You will be disconnected from the watch party.',
      icon: 'question', showCancelButton: true,
      confirmButtonColor: '#ef4444', cancelButtonColor: '#6b7280',
      confirmButtonText: 'Leave'
    }).then(r => { 
      if (r.isConfirmed) {
        // Emit leave event and navigate
        const sock = getSocket();
        if (sock?.connected && roomCode) {
          sock.emit("leave-party", { partyCode: roomCode });
        }
        navigate('/'); 
      }
    });
  };

  const syncColors = { synced: "text-green-400", syncing: "text-yellow-400", desynced: "text-red-400" };
  const syncLabels = { synced: "Synced", syncing: "Syncing...", desynced: "Out of Sync" };
  const syncBgColors = { synced: "bg-green-500/10 border-green-500/20", syncing: "bg-yellow-500/10 border-yellow-500/20", desynced: "bg-red-500/10 border-red-500/20" };
  const syncDotColors = { synced: "bg-green-500", syncing: "bg-yellow-500 animate-pulse", desynced: "bg-red-500" };

  const iframeSrc = buildEmbedUrl(currentVideo, isPlaying, isMuted);
  const visibleMessages = chatMessages.filter(m => !localMessages.includes(m.id));

  return (
    <div className="h-screen bg-[#0a0b1e] text-white flex overflow-hidden">
      {/* Left: Video */}
      <div className={`flex-1 flex flex-col ${isTheaterMode ? "w-full" : ""}`}>
        {/* Nav */}
        <nav className="flex items-center justify-between px-4 py-2.5 bg-[#0d0e24] border-b border-[#252648] flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <span className="text-sm font-bold tracking-wide hidden sm:block">CoView</span>
          </div>

          <div className="flex items-center gap-2">
            <ConnectionStatus status={connStatus} />
            <div className={`flex items-center gap-1.5 px-3 py-1.5 ${syncBgColors[syncStatus]} border rounded-full`}>
              <div className={`w-1.5 h-1.5 rounded-full ${syncDotColors[syncStatus]}`} />
              <span className={`text-xs font-semibold ${syncColors[syncStatus]}`}>{syncLabels[syncStatus]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {roomCode && (
              <div className="flex items-center gap-1 px-2.5 py-1 bg-[#13142e] border border-[#252648] rounded-lg">
                <span className="text-xs text-gray-400">Room:</span>
                <span className="text-xs font-bold text-indigo-400 font-mono">{roomCode}</span>
              </div>
            )}
            <button onClick={() => setShowShortcuts(true)} title="Keyboard Shortcuts"
              className="p-1.5 text-gray-400 hover:text-white hover:bg-[#1a1b3a] rounded transition-all">
              <Keyboard className="h-4 w-4" />
            </button>
            <button onClick={handleLeave} title="Leave Room"
              className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-all">
              <LogOut className="h-4 w-4" />
            </button>
            <img src={user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=User`} alt="Profile"
              className="w-8 h-8 rounded-full border-2 border-[#252648] object-cover cursor-pointer hover:border-indigo-500 transition-all"
              onClick={() => navigate("/profile")} />
          </div>
        </nav>

        {/* Video */}
        <div className="flex-1 relative bg-black">
          <iframe key={iframeSrc} src={iframeSrc} className="w-full h-full" frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen title="Video Player" />

          {onlineUsers.length > 0 && (
            <div className="absolute top-4 right-4 flex items-center gap-1">
              <div className="flex -space-x-2">
                {onlineUsers.slice(0, 4).map((u, idx) => (
                  <img key={idx} src={`https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`}
                    className="w-8 h-8 rounded-full border-2 border-[#0a0b1e]" title={u.username} alt={u.username} />
                ))}
              </div>
              {onlineUsers.length > 4 && (
                <div className="w-8 h-8 rounded-full bg-indigo-600 border-2 border-[#0a0b1e] flex items-center justify-center text-xs font-bold">+{onlineUsers.length - 4}</div>
              )}
            </div>
          )}

          {/* Controls overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button onClick={handlePlayPause}
                  className={`text-white transition-colors ${!isHost ? "opacity-40 cursor-not-allowed" : "hover:text-gray-300"}`}
                  title={!isHost ? "Only the host can control playback" : "Space"}>
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </button>
                <button onClick={handleMuteToggle} className="text-white hover:text-gray-300 transition-colors" title="M">
                  {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                {!isHost && <span className="text-xs text-gray-500 italic hidden sm:block">Host controls playback</span>}
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => { setActiveTab('chat'); }} className={`transition-colors ${activeTab === 'chat' && !isTheaterMode ? "text-indigo-400" : "text-gray-400 hover:text-white"}`}>
                  <MessageSquare className="h-4 w-4" />
                </button>
                <button onClick={() => setIsTheaterMode(v => !v)} className={`${isTheaterMode ? "text-indigo-400" : "text-gray-400"} hover:text-white transition-colors`} title="Theater Mode">
                  <Theater className="h-4 w-4" />
                </button>
                <button onClick={() => setShowSettings(true)} className="text-gray-400 hover:text-white transition-colors">
                  <Settings className="h-4 w-4" />
                </button>
                <button onClick={handleFullscreen} className="text-gray-400 hover:text-white transition-colors" title="F">
                  <Maximize className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Sidebar */}
      {!isTheaterMode && (
        <div className="w-80 bg-[#0d0e24] border-l border-[#252648] flex flex-col flex-shrink-0">
          {/* Tab bar */}
          <div className="flex border-b border-[#252648] overflow-x-auto flex-shrink-0">
            {SIDEBAR_TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} title={tab.label}
                className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 px-1 text-[10px] font-semibold transition-all relative min-w-0 ${activeTab === tab.id ? 'text-indigo-400' : 'text-gray-500 hover:text-gray-300'}`}>
                {tab.icon}
                <span className="hidden sm:block truncate">{tab.label}</span>
                {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
                {tab.id === 'users' && onlineUsers.length > 0 && (
                  <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-indigo-600 rounded-full text-[8px] flex items-center justify-center text-white font-bold">{onlineUsers.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto">
            {/* ── CHAT TAB ── */}
            {activeTab === 'chat' && (
              <div className="flex flex-col h-full">
                <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0" style={{ maxHeight: 'calc(100vh - 280px)' }}>
                  {visibleMessages.length === 0 && (
                    <div className="text-center text-gray-600 text-sm mt-8">No messages yet. Say something!</div>
                  )}
                  {visibleMessages.map(msg => (
                    <div key={msg.id} className={`flex gap-2.5 group ${msg.isSystem ? "justify-center" : ""}`}>
                      {msg.isSystem ? (
                        <span className={`text-xs ${msg.color} bg-[#13142e] px-3 py-1 rounded-full`}>{msg.message}</span>
                      ) : (
                        <>
                          {msg.avatar ? (
                            <img src={msg.avatar} alt={msg.user} className="w-7 h-7 rounded-full object-cover flex-shrink-0 mt-0.5" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                              {msg.user?.[0]?.toUpperCase()}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-1.5 mb-0.5">
                              <button onClick={() => handleMention(msg.user)} className={`font-semibold text-xs ${msg.color} hover:underline`}>{msg.user}</button>
                              <span className="text-[10px] text-gray-600">{msg.timestamp}</span>
                            </div>
                            <p className="text-sm text-gray-300 leading-relaxed break-words">{msg.message}</p>
                          </div>
                          {msg.user === user?.name && (
                            <button onClick={() => handleDeleteMessage(msg.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 text-gray-600 hover:text-red-400 transition-all flex-shrink-0 self-start mt-0.5">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {/* Typing indicator */}
                {typingUsers.length > 0 && (
                  <div className="px-3 py-1 text-xs text-gray-500 italic flex-shrink-0">
                    {typingUsers.slice(0, 2).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                  </div>
                )}

                {/* Emoji picker */}
                {showEmojiPicker && (
                  <div className="px-3 py-2 border-t border-[#252648] flex-shrink-0">
                    <div className="flex flex-wrap gap-1">
                      {EMOJIS.map(e => (
                        <button key={e} onClick={() => handleEmojiClick(e)}
                          className="w-8 h-8 flex items-center justify-center text-lg hover:bg-[#1a1b3a] rounded transition-all hover:scale-110">
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input */}
                <div className="p-3 border-t border-[#252648] flex-shrink-0">
                  <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <button type="button" onClick={() => setShowEmojiPicker(v => !v)}
                      className={`p-2 rounded-lg transition-all flex-shrink-0 ${showEmojiPicker ? 'text-indigo-400 bg-indigo-500/10' : 'text-gray-500 hover:text-gray-300'}`}>
                      <Smile className="h-4 w-4" />
                    </button>
                    <input ref={inputRef} type="text" value={newMessage} onChange={handleTyping}
                      placeholder="Message... (@mention)"
                      className="flex-1 px-3 py-2 bg-[#0a0b1e] border border-[#252648] rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-all min-w-0" />
                    <button type="submit" className="p-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all flex-shrink-0">
                      <Send className="h-4 w-4 text-white" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ── USERS TAB ── */}
            {activeTab === 'users' && (
              <div className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Participants</h3>
                  <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{onlineUsers.length} online</span>
                </div>
                <UserListPanel />
              </div>
            )}

            {/* ── INVITE TAB ── */}
            {activeTab === 'invite' && (
              <div className="p-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Invite Friends</h3>
                <InvitePanel partyCode={partyCode} />
              </div>
            )}

            {/* ── SETTINGS TAB ── */}
            {activeTab === 'settings' && (
              <div className="p-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Room Settings</h3>
                <RoomSettingsPanel partyCode={partyCode} />
              </div>
            )}

            {/* ── WEBCAM TAB ── */}
            {activeTab === 'webcam' && (
              <div className="p-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Webcam</h3>
                <WebcamPanel />
              </div>
            )}

            {/* ── AUDIO TAB ── */}
            {activeTab === 'audio' && (
              <div className="p-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Audio Settings</h3>
                <AudioPanel />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Playback Settings Modal */}
      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="Playback Settings">
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Playback Speed</label>
            <div className="grid grid-cols-4 gap-2">
              {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(speed => (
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
              {["720p", "1080p", "4K"].map(q => (
                <button key={q} onClick={() => setQuality(q)}
                  className={`py-2 rounded-lg text-sm font-medium transition-all ${quality === q ? "bg-indigo-600 text-white" : "bg-[#0a0b1e] border border-[#252648] text-gray-400 hover:text-white"}`}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Keyboard Shortcuts Modal */}
      <Modal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} title="Keyboard Shortcuts">
        <KeyboardShortcutsModal />
      </Modal>
    </div>
  );
};

export default ViewingScreenChat;

const VideoService = require("../../services/VideoService");
const RoomManager = require("../../services/RoomManager");

module.exports = (io, socket) => {

    socket.on("video-load", ({ partyCode, provider, source }) => {
        if (!RoomManager.isHost(partyCode, socket.user.id)) return;
        const state = VideoService.loadVideo(partyCode, provider, source);
        io.to(partyCode).emit("video-loaded", state);
        io.to(partyCode).emit("notification", { type: "video-changed", message: "Video changed" });
    });

    socket.on("video-play", ({ partyCode, currentTime }) => {
        if (!RoomManager.isHost(partyCode, socket.user.id)) return;
        const state = VideoService.play(partyCode, currentTime);
        socket.to(partyCode).emit("video-played", state);
    });

    socket.on("video-pause", ({ partyCode, currentTime }) => {
        if (!RoomManager.isHost(partyCode, socket.user.id)) return;
        const state = VideoService.pause(partyCode, currentTime);
        socket.to(partyCode).emit("video-paused", state);
    });

    socket.on("video-seek", ({ partyCode, currentTime }) => {
        if (!RoomManager.isHost(partyCode, socket.user.id)) return;
        const state = VideoService.seek(partyCode, currentTime);
        socket.to(partyCode).emit("video-seeked", state);
    });

    socket.on("video-stop", ({ partyCode }) => {
        if (!RoomManager.isHost(partyCode, socket.user.id)) return;
        const state = VideoService.pause(partyCode, 0);
        io.to(partyCode).emit("video-paused", state);
        io.to(partyCode).emit("notification", { type: "video-stopped", message: "Video stopped by host" });
    });

    socket.on("video-speed", ({ partyCode, speed }) => {
        if (!RoomManager.isHost(partyCode, socket.user.id)) return;
        RoomManager.updateVideo(partyCode, { playbackRate: speed });
        socket.to(partyCode).emit("video-speed-changed", { speed });
    });

    socket.on("video-sync-request", ({ partyCode }) => {
        const video = RoomManager.getVideo(partyCode);
        if (!video) return;
        socket.emit("video-sync-response", {
            ...video,
            authoritativeTime: RoomManager.getAuthoritativeTime(partyCode)
        });
    });
};

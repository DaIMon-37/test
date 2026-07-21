const ChatService = require("../../services/ChatService");
const PartyService = require("../../services/PartyService");
const RoomManager = require("../../services/RoomManager");

const MAX_MESSAGE_LENGTH = 500;

module.exports = (io, socket) => {
    socket.on("send-message", async ({ partyCode, message }) => {
        try {
            if (!partyCode || !message || !message.trim()) return;

            // Block muted users
            if (RoomManager.isMuted(partyCode, socket.user.id)) {
                socket.emit("chat-error", { message: "You are muted in this room." });
                return;
            }

            const sanitized = message.trim().slice(0, MAX_MESSAGE_LENGTH);

            const party = await PartyService.getPartyByCode(partyCode);
            const saved = await ChatService.saveMessage({
                partyId: party.id,
                userId: socket.user.id,
                message: sanitized
            });

            io.to(partyCode).emit("receive-message", {
                id: saved.id,
                partyId: party.id,
                userId: socket.user.id,
                username: socket.user.username,
                message: saved.message,
                createdAt: saved.created_at
            });
        } catch (err) {
            socket.emit("chat-error", { message: err.message });
        }
    });
};

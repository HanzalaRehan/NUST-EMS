import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "";

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
  }

  connect(token) {
    if (this.socket?.connected) return;

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on("connect", () => {
      console.log("🔌 Socket connected");
    });

    this.socket.on("disconnect", (reason) => {
      console.log("🔌 Socket disconnected:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
    });

    // Re-attach stored listeners
    this.listeners.forEach((callback, event) => {
      this.socket.on(event, callback);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }

  // Room management
  joinSociety(societyId) {
    this.socket?.emit("join_society", societyId);
  }

  leaveSociety(societyId) {
    this.socket?.emit("leave_society", societyId);
  }

  joinChannel(channelId) {
    this.socket?.emit("join_channel", channelId);
  }

  leaveChannel(channelId) {
    this.socket?.emit("leave_channel", channelId);
  }

  // Typing indicators
  startTyping(channelId) {
    this.socket?.emit("typing_start", { channelId });
  }

  stopTyping(channelId) {
    this.socket?.emit("typing_stop", { channelId });
  }

  // Event listeners
  on(event, callback) {
    this.listeners.set(event, callback);
    this.socket?.on(event, callback);
  }

  off(event) {
    const callback = this.listeners.get(event);
    if (callback) {
      this.socket?.off(event, callback);
      this.listeners.delete(event);
    }
  }

  // Message events
  onNewMessage(callback) {
    this.on("new_message", callback);
  }

  onMessageEdited(callback) {
    this.on("message_edited", callback);
  }

  onMessageDeleted(callback) {
    this.on("message_deleted", callback);
  }

  onUserTyping(callback) {
    this.on("user_typing", callback);
  }

  onUserStoppedTyping(callback) {
    this.on("user_stopped_typing", callback);
  }

  onUserPresence(callback) {
    this.on("user_presence", callback);
  }

  onReactionAdded(callback) {
    this.on("reaction_added", callback);
  }

  onReactionRemoved(callback) {
    this.on("reaction_removed", callback);
  }

  // Notification events
  onNotification(callback) {
    this.on("notification", callback);
  }
}

// Singleton instance
const socketService = new SocketService();

export default socketService;

const jwt = require("jsonwebtoken");
const config = require("../config");
const { User, Society } = require("../models");

class SocketService {
  constructor(io, redis = null) {
    this.io = io;
    this.redis = redis;
    this.userSockets = new Map(); // userId -> Set of socket ids
    this.socketUsers = new Map(); // socketId -> userId

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const token =
          socket.handshake.auth.token || socket.handshake.query.token;

        if (!token) {
          return next(new Error("Authentication required"));
        }

        const decoded = jwt.verify(token, config.jwtSecret);
        const user = await User.findById(decoded.id).select("-password");

        if (!user || !user.isActive) {
          return next(new Error("User not found or inactive"));
        }

        socket.user = user;
        next();
      } catch (error) {
        next(new Error("Authentication failed"));
      }
    });
  }

  setupEventHandlers() {
    this.io.on("connection", (socket) => {
      console.log(`🔌 User connected: ${socket.user.name} (${socket.id})`);
      this.handleConnection(socket);

      // Room management
      socket.on("join_society", (societyId) =>
        this.joinSociety(socket, societyId)
      );
      socket.on("leave_society", (societyId) =>
        this.leaveSociety(socket, societyId)
      );
      socket.on("join_channel", (channelId) =>
        this.joinChannel(socket, channelId)
      );
      socket.on("leave_channel", (channelId) =>
        this.leaveChannel(socket, channelId)
      );

      // Typing indicators
      socket.on("typing_start", (data) => this.handleTypingStart(socket, data));
      socket.on("typing_stop", (data) => this.handleTypingStop(socket, data));

      // Presence
      socket.on("ping", () => this.handlePing(socket));

      // Disconnect
      socket.on("disconnect", () => this.handleDisconnect(socket));
    });
  }

  handleConnection(socket) {
    const userId = socket.user._id.toString();

    // Track socket
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId).add(socket.id);
    this.socketUsers.set(socket.id, userId);

    // Join user's personal room for direct notifications
    socket.join(`user:${userId}`);

    // Auto-join user's societies
    socket.user.societies.forEach((membership) => {
      socket.join(`society:${membership.society}`);
    });

    // Update online status
    this.broadcastPresence(userId, "online");
  }

  handleDisconnect(socket) {
    const userId = socket.user._id.toString();
    console.log(`🔌 User disconnected: ${socket.user.name} (${socket.id})`);

    // Remove socket tracking
    if (this.userSockets.has(userId)) {
      this.userSockets.get(userId).delete(socket.id);
      if (this.userSockets.get(userId).size === 0) {
        this.userSockets.delete(userId);
        // User is completely offline
        this.broadcastPresence(userId, "offline");
      }
    }
    this.socketUsers.delete(socket.id);
  }

  async joinSociety(socket, societyId) {
    try {
      const society = await Society.findById(societyId);
      if (!society) return;

      // Verify user has access
      if (!society.hasAccess(socket.user._id)) {
        socket.emit("error", { message: "Access denied to society" });
        return;
      }

      socket.join(`society:${societyId}`);
      console.log(`User ${socket.user.name} joined society ${society.name}`);
    } catch (error) {
      console.error("Error joining society:", error);
    }
  }

  leaveSociety(socket, societyId) {
    socket.leave(`society:${societyId}`);
  }

  joinChannel(socket, channelId) {
    socket.join(`channel:${channelId}`);
    console.log(`User ${socket.user.name} joined channel ${channelId}`);
  }

  leaveChannel(socket, channelId) {
    socket.leave(`channel:${channelId}`);
  }

  handleTypingStart(socket, { channelId }) {
    socket.to(`channel:${channelId}`).emit("user_typing", {
      userId: socket.user._id,
      userName: socket.user.name,
      channelId,
    });
  }

  handleTypingStop(socket, { channelId }) {
    socket.to(`channel:${channelId}`).emit("user_stopped_typing", {
      userId: socket.user._id,
      channelId,
    });
  }

  handlePing(socket) {
    socket.emit("pong");
  }

  broadcastPresence(userId, status) {
    // Broadcast to all societies the user is part of
    const user = this.userSockets.has(userId);
    this.io.emit("user_presence", { userId, status });
  }

  // Utility methods for emitting events

  /**
   * Send event to specific user
   */
  sendToUser(userId, event, data) {
    this.io.to(`user:${userId}`).emit(event, data);
  }

  /**
   * Send event to all members of a society
   */
  sendToSociety(societyId, event, data) {
    this.io.to(`society:${societyId}`).emit(event, data);
  }

  /**
   * Send event to all users in a channel
   */
  sendToChannel(channelId, event, data) {
    this.io.to(`channel:${channelId}`).emit(event, data);
  }

  /**
   * Get online status of a user
   */
  isUserOnline(userId) {
    return this.userSockets.has(userId.toString());
  }

  /**
   * Get all online user IDs
   */
  getOnlineUsers() {
    return Array.from(this.userSockets.keys());
  }
}

module.exports = SocketService;

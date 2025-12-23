const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const config = require("./config");
const connectDB = require("./config/database");
const { SocketService, redisService } = require("./services");
const { errorHandler, notFound } = require("./middleware");
const {
  authRoutes,
  userRoutes,
  societyRoutes,
  channelRoutes,
  messageRoutes,
  notificationRoutes,
  eventRoutes,
} = require("./routes");

// Create Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: config.frontendUrl,
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Make io accessible to routes
app.set("io", io);

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS
app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Logging
if (config.nodeEnv === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API info
app.get("/api", (req, res) => {
  res.json({
    name: "NUST EMS API",
    version: "1.0.0",
    description: "NUST Event Management System API",
      endpoints: {
        auth: "/api/auth",
        users: "/api/users",
        societies: "/api/societies",
        channels: "/api/channels",
        messages: "/api/messages",
        notifications: "/api/notifications",
        events: "/api/events",
      },
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/societies", societyRoutes);
app.use("/api/channels", channelRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/events", eventRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Connect to Redis (optional - graceful fallback)
    try {
      await redisService.connect();
    } catch (redisError) {
      console.warn("⚠️ Redis not available, running without caching");
    }

    // Initialize Socket Service
    const socketService = new SocketService(io, redisService);
    app.set("socketService", socketService);

    // Start HTTP server
    server.listen(config.port, () => {
      console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║     🎓 NUST Event Management System                      ║
║     🚀 Server running on port ${config.port}                      ║
║     📊 Environment: ${config.nodeEnv}                        ║
║     🔗 API: http://localhost:${config.port}/api                   ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    process.on("SIGTERM", gracefulShutdown);
    process.on("SIGINT", gracefulShutdown);
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

const gracefulShutdown = async () => {
  console.log("\n🛑 Shutting down gracefully...");

  try {
    // Close Socket.IO
    io.close();

    // Disconnect Redis
    await redisService.disconnect();

    // Close HTTP server
    server.close(() => {
      console.log("👋 Server closed");
      process.exit(0);
    });
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
};

// Start the server
startServer();

module.exports = { app, server, io };

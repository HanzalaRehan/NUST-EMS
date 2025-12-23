require("dotenv").config();

module.exports = {
  // Server
  port: process.env.PORT || 5500,
  nodeEnv: process.env.NODE_ENV || "development",

  // MongoDB
  mongodbUri: process.env.MONGODB_URI || "mongodb://localhost:27017/nust_ems",

  // JWT
  jwtSecret: process.env.JWT_SECRET || "default_secret_change_me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",

  // Redis
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
  },

  // CORS
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",

  // Channel Types
  channelTypes: {
    ANNOUNCEMENT: "announcement",
    ANNOUNCEMENTS: "announcements",
    GENERAL: "general",
    DISCUSSION: "discussion",
    TEXT: "text",
    EVENTS: "events",
  },

  // User Roles
  roles: {
    GUEST: "guest",
    USER: "user",
    ADMIN: "admin",
    OWNER: "owner",
  },
};

const Redis = require("ioredis");
const config = require("../config");

class RedisService {
  constructor() {
    this.client = null;
    this.subscriber = null;
    this.publisher = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      const options = {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password || undefined,
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        retryStrategy: (times) => {
          // Stop retrying after 3 attempts
          if (times > 3) {
            console.warn("⚠️ Redis not available - running without caching");
            return null; // Stop retrying
          }
          return Math.min(times * 50, 500);
        },
        lazyConnect: true, // Don't connect immediately
      };

      this.client = new Redis(options);
      this.subscriber = new Redis(options);
      this.publisher = new Redis(options);

      // Event handlers
      this.client.on("connect", () => {
        console.log("✅ Redis connected");
        this.isConnected = true;
      });

      this.client.on("error", (err) => {
        // Only log first error, suppress subsequent reconnection errors
        if (this.isConnected) {
          console.warn("⚠️ Redis disconnected:", err.message);
        }
        this.isConnected = false;
      });

      this.client.on("close", () => {
        if (this.isConnected) {
          console.warn("⚠️ Redis connection closed");
        }
        this.isConnected = false;
      });

      // Try to connect
      await this.client.connect();
      await this.subscriber.connect();
      await this.publisher.connect();

      return true;
    } catch (error) {
      console.warn("⚠️ Redis not available - running without caching");
      this.isConnected = false;
      // Disconnect any partial connections
      if (this.client) this.client.disconnect(false);
      if (this.subscriber) this.subscriber.disconnect(false);
      if (this.publisher) this.publisher.disconnect(false);
      return false;
    }
  }

  // Cache methods
  async get(key) {
    if (!this.isConnected) return null;
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error("Redis get error:", error);
      return null;
    }
  }

  async set(key, value, expireSeconds = 3600) {
    if (!this.isConnected) return false;
    try {
      await this.client.set(key, JSON.stringify(value), "EX", expireSeconds);
      return true;
    } catch (error) {
      console.error("Redis set error:", error);
      return false;
    }
  }

  async delete(key) {
    if (!this.isConnected) return false;
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error("Redis delete error:", error);
      return false;
    }
  }

  async deletePattern(pattern) {
    if (!this.isConnected) return false;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
      return true;
    } catch (error) {
      console.error("Redis deletePattern error:", error);
      return false;
    }
  }

  // Pub/Sub methods for Socket.IO scaling
  async publish(channel, message) {
    if (!this.isConnected) return false;
    try {
      await this.publisher.publish(channel, JSON.stringify(message));
      return true;
    } catch (error) {
      console.error("Redis publish error:", error);
      return false;
    }
  }

  async subscribe(channel, callback) {
    if (!this.isConnected) return false;
    try {
      await this.subscriber.subscribe(channel);
      this.subscriber.on("message", (ch, message) => {
        if (ch === channel) {
          callback(JSON.parse(message));
        }
      });
      return true;
    } catch (error) {
      console.error("Redis subscribe error:", error);
      return false;
    }
  }

  // User presence methods
  async setUserOnline(userId) {
    return this.set(`user:online:${userId}`, true, 60);
  }

  async setUserOffline(userId) {
    return this.delete(`user:online:${userId}`);
  }

  async isUserOnline(userId) {
    const status = await this.get(`user:online:${userId}`);
    return !!status;
  }

  // Message caching
  async cacheMessage(channelId, message) {
    const key = `channel:${channelId}:messages`;
    if (!this.isConnected) return false;
    try {
      await this.client.lpush(key, JSON.stringify(message));
      await this.client.ltrim(key, 0, 99); // Keep last 100 messages
      await this.client.expire(key, 3600); // 1 hour TTL
      return true;
    } catch (error) {
      console.error("Redis cacheMessage error:", error);
      return false;
    }
  }

  async getRecentMessages(channelId, count = 50) {
    if (!this.isConnected) return null;
    try {
      const messages = await this.client.lrange(
        `channel:${channelId}:messages`,
        0,
        count - 1
      );
      return messages.map((m) => JSON.parse(m)).reverse();
    } catch (error) {
      console.error("Redis getRecentMessages error:", error);
      return null;
    }
  }

  // Rate limiting
  async checkRateLimit(userId, action, maxRequests = 100, windowSeconds = 60) {
    if (!this.isConnected) return true; // Allow if Redis is down
    try {
      const key = `ratelimit:${userId}:${action}`;
      const current = await this.client.incr(key);

      if (current === 1) {
        await this.client.expire(key, windowSeconds);
      }

      return current <= maxRequests;
    } catch (error) {
      console.error("Redis rate limit error:", error);
      return true;
    }
  }

  async disconnect() {
    try {
      if (this.client && this.isConnected) {
        await this.client.quit();
      } else if (this.client) {
        this.client.disconnect(false);
      }

      if (this.subscriber && this.isConnected) {
        await this.subscriber.quit();
      } else if (this.subscriber) {
        this.subscriber.disconnect(false);
      }

      if (this.publisher && this.isConnected) {
        await this.publisher.quit();
      } else if (this.publisher) {
        this.publisher.disconnect(false);
      }

      this.isConnected = false;
      console.log("✅ Redis disconnected");
    } catch (error) {
      // Silent fail on disconnect
      this.isConnected = false;
    }
  }
}

// Singleton instance
const redisService = new RedisService();

module.exports = redisService;

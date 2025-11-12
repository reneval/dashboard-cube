import { createClient, RedisClientType } from 'redis';
import { CACHE_TTL } from '@dashboard/core';

export class RedisService {
  private client: RedisClientType | null = null;
  private connected: boolean = false;

  async connect() {
    if (this.connected) {
      return;
    }

    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        password: process.env.REDIS_PASSWORD,
      });

      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err);
      });

      this.client.on('connect', () => {
        console.log('✓ Redis connected');
      });

      await this.client.connect();
      this.connected = true;
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client && this.connected) {
      await this.client.quit();
      this.connected = false;
      console.log('Redis disconnected');
    }
  }

  // Generic cache operations

  async get<T>(key: string): Promise<T | null> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    try {
      const value = await this.client!.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error(`Failed to get key ${key}:`, error);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    try {
      const serialized = JSON.stringify(value);
      if (ttl) {
        await this.client!.setEx(key, ttl, serialized);
      } else {
        await this.client!.set(key, serialized);
      }
      return true;
    } catch (error) {
      console.error(`Failed to set key ${key}:`, error);
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    try {
      await this.client!.del(key);
      return true;
    } catch (error) {
      console.error(`Failed to delete key ${key}:`, error);
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    try {
      const result = await this.client!.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`Failed to check existence of key ${key}:`, error);
      return false;
    }
  }

  // Domain-specific cache methods

  async cacheQueryResult(queryHash: string, result: any, ttl: number = CACHE_TTL.medium): Promise<boolean> {
    const key = `query:${queryHash}`;
    return this.set(key, {
      result,
      cached: true,
      cachedAt: new Date().toISOString(),
    }, ttl);
  }

  async getQueryResult(queryHash: string): Promise<any | null> {
    const key = `query:${queryHash}`;
    return this.get(key);
  }

  async cachePermissions(userId: string, permissions: any, ttl: number = CACHE_TTL.long): Promise<boolean> {
    const key = `permissions:${userId}`;
    return this.set(key, permissions, ttl);
  }

  async getPermissions(userId: string): Promise<any | null> {
    const key = `permissions:${userId}`;
    return this.get(key);
  }

  async invalidatePermissions(userId: string): Promise<boolean> {
    const key = `permissions:${userId}`;
    return this.del(key);
  }

  async cacheDashboard(dashboardId: string, dashboard: any, ttl: number = CACHE_TTL.dashboard): Promise<boolean> {
    const key = `dashboard:${dashboardId}`;
    return this.set(key, dashboard, ttl);
  }

  async getDashboard(dashboardId: string): Promise<any | null> {
    const key = `dashboard:${dashboardId}`;
    return this.get(key);
  }

  async invalidateDashboard(dashboardId: string): Promise<boolean> {
    const key = `dashboard:${dashboardId}`;
    return this.del(key);
  }

  async invalidateOrganizationCache(organizationId: string): Promise<boolean> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    try {
      // Find all keys for this organization
      const pattern = `*:${organizationId}:*`;
      const keys = await this.client!.keys(pattern);

      if (keys.length > 0) {
        await this.client!.del(keys);
      }

      return true;
    } catch (error) {
      console.error(`Failed to invalidate organization cache:`, error);
      return false;
    }
  }

  // Rate limiting

  async checkRateLimit(identifier: string, limit: number, windowSeconds: number): Promise<boolean> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    const key = `ratelimit:${identifier}`;

    try {
      const current = await this.client!.incr(key);

      if (current === 1) {
        await this.client!.expire(key, windowSeconds);
      }

      return current <= limit;
    } catch (error) {
      console.error('Rate limit check failed:', error);
      // Fail open to avoid blocking users on cache errors
      return true;
    }
  }

  // Pub/Sub for real-time updates

  async publish(channel: string, message: any): Promise<boolean> {
    if (!this.client || !this.connected) {
      await this.connect();
    }

    try {
      await this.client!.publish(channel, JSON.stringify(message));
      return true;
    } catch (error) {
      console.error(`Failed to publish to channel ${channel}:`, error);
      return false;
    }
  }
}

// Singleton instance
export const redisService = new RedisService();

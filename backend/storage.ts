import { evStats, forecasts, regions, chargingRecords, users, apiKeys, type InsertEvStat, type InsertForecast, type InsertRegion, type InsertChargingRecord, type InsertUser, type User, type ApiKey } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

export interface IStorage {
  // Users
  getUserByEmail(email: string): Promise<User | null>;
  getUserById(id: number): Promise<User | null>;
  createUser(data: InsertUser): Promise<User>;

  // Stats
  getEvStats(userId: number, region?: string, evType?: string): Promise<typeof evStats.$inferSelect[]>;
  createEvStats(userId: number, stats: Omit<InsertEvStat, "userId">[]): Promise<void>;

  // Charging Records
  createChargingRecords(userId: number, records: Omit<InsertChargingRecord, "userId">[]): Promise<void>;
  getChargingRecords(userId: number, region?: string): Promise<typeof chargingRecords.$inferSelect[]>;

  // Forecasts
  getForecasts(userId: number, region?: string, evType?: string): Promise<typeof forecasts.$inferSelect[]>;
  createForecasts(userId: number, forecastsData: Omit<InsertForecast, "userId">[]): Promise<typeof forecasts.$inferSelect[]>;

  // Regions (global)
  getRegions(): Promise<string[]>;
  createRegion(region: InsertRegion): Promise<void>;

  // Clear user data
  clearAllData(userId: number): Promise<void>;

  // API Keys
  createApiKey(userId: number, name: string): Promise<ApiKey>;
  getApiKeys(userId: number): Promise<ApiKey[]>;
  deleteApiKey(userId: number, keyId: number): Promise<void>;
  getApiKeyByKey(key: string): Promise<ApiKey | null>;

  // Admin
  getAdminStats(): Promise<{ totalUsers: number; totalUploads: number; totalForecasts: number; usersWithData: number }>;
}

export class DatabaseStorage implements IStorage {
  async getUserByEmail(email: string): Promise<User | null> {
    const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
    return rows[0] ?? null;
  }

  async getUserById(id: number): Promise<User | null> {
    const rows = await db.select().from(users).where(eq(users.id, id));
    return rows[0] ?? null;
  }

  async createUser(data: InsertUser): Promise<User> {
    const rows = await db.insert(users).values({ ...data, email: data.email.toLowerCase().trim() }).returning();
    return rows[0];
  }

  async getEvStats(userId: number, region?: string, evType?: string) {
    const conditions = [eq(evStats.userId, userId)];
    if (region) conditions.push(eq(evStats.region, region));
    if (evType) conditions.push(eq(evStats.evType, evType));
    return await db.select().from(evStats).where(and(...conditions));
  }

  async createEvStats(userId: number, stats: Omit<InsertEvStat, "userId">[]) {
    if (stats.length === 0) return;
    await db.insert(evStats).values(stats.map(s => ({ ...s, userId })));
  }

  async getForecasts(userId: number, region?: string, evType?: string) {
    const conditions = [eq(forecasts.userId, userId)];
    if (region) conditions.push(eq(forecasts.region, region));
    if (evType) conditions.push(eq(forecasts.evType, evType));
    return await db.select().from(forecasts).where(and(...conditions));
  }

  async createForecasts(userId: number, forecastsData: Omit<InsertForecast, "userId">[]) {
    if (forecastsData.length === 0) return [];
    return await db.insert(forecasts).values(forecastsData.map(f => ({ ...f, userId }))).returning();
  }

  async getChargingRecords(userId: number, region?: string) {
    const conditions = [eq(chargingRecords.userId, userId)];
    if (region) conditions.push(eq(chargingRecords.region, region));
    return await db.select().from(chargingRecords).where(and(...conditions));
  }

  async createChargingRecords(userId: number, records: Omit<InsertChargingRecord, "userId">[]) {
    if (records.length === 0) return;
    await db.insert(chargingRecords).values(records.map(r => ({ ...r, userId })));
  }

  async getRegions() {
    const rows = await db.select().from(regions);
    return rows.map(r => r.name);
  }

  async createRegion(region: InsertRegion) {
    const existing = await db.select().from(regions).where(eq(regions.name, region.name));
    if (existing.length === 0) {
      await db.insert(regions).values(region);
    }
  }

  async clearAllData(userId: number) {
    await db.delete(forecasts).where(eq(forecasts.userId, userId));
    await db.delete(evStats).where(eq(evStats.userId, userId));
    await db.delete(chargingRecords).where(eq(chargingRecords.userId, userId));
  }

  async createApiKey(userId: number, name: string): Promise<ApiKey> {
    const key = crypto.randomBytes(32).toString("hex");
    const rows = await db.insert(apiKeys).values({ userId, name, key }).returning();
    return rows[0];
  }

  async getApiKeys(userId: number): Promise<ApiKey[]> {
    return await db.select().from(apiKeys).where(eq(apiKeys.userId, userId));
  }

  async deleteApiKey(userId: number, keyId: number): Promise<void> {
    await db.delete(apiKeys).where(and(eq(apiKeys.id, keyId), eq(apiKeys.userId, userId)));
  }

  async getApiKeyByKey(key: string): Promise<ApiKey | null> {
    const rows = await db.select().from(apiKeys).where(eq(apiKeys.key, key));
    return rows[0] ?? null;
  }

  async getAdminStats() {
    const allUsers = await db.select().from(users);
    const allEvStats = await db.select().from(evStats);
    const allForecasts = await db.select().from(forecasts);
    const usersWithData = new Set(allEvStats.map(s => s.userId)).size;
    return {
      totalUsers: allUsers.length,
      totalUploads: allEvStats.length,
      totalForecasts: allForecasts.length,
      usersWithData,
    };
  }
}

export const storage = new DatabaseStorage();

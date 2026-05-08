import { pgTable, text, serial, integer, doublePrecision, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const regions = pgTable("regions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

// Historical Data
export const evStats = pgTable("ev_stats", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  region: text("region").notNull(),
  year: integer("year").notNull(),
  evType: text("ev_type").notNull(),
  count: integer("count").notNull(),
  chargingDemandKwh: doublePrecision("charging_demand_kwh").notNull(),
});

// Detailed Charging Records
export const chargingRecords = pgTable("charging_records", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  region: text("region").notNull(),
  vehicleModel: text("vehicle_model").notNull(),
  batteryCapacityKwh: doublePrecision("battery_capacity_kwh"),
  energyConsumedKwh: doublePrecision("energy_consumed_kwh").notNull(),
  chargingDurationHours: doublePrecision("charging_duration_hours"),
  chargingRateKw: doublePrecision("charging_rate_kw"),
  chargerType: text("charger_type"),
  userType: text("user_type"),
  chargingStartTime: timestamp("charging_start_time").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Forecast Results
export const forecasts = pgTable("forecasts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  region: text("region").notNull(),
  year: integer("year").notNull(),
  evType: text("ev_type").notNull(),
  predictedCount: integer("predicted_count").notNull(),
  predictedDemandKwh: doublePrecision("predicted_demand_kwh").notNull(),
  modelUsed: text("model_used").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// API Keys for public API access
export const apiKeys = pgTable("api_keys", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  key: text("key").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
  lastUsedAt: timestamp("last_used_at"),
});

// Grid Impact Analysis Tables
export const gridCapacity = pgTable("grid_capacity", {
  id: serial("id").primaryKey(),
  region: text("region").notNull(),
  substationName: varchar("substation_name", { length: 255 }),
  currentCapacityMw: doublePrecision("current_capacity_mw").notNull(),
  evLoadMw: doublePrecision("ev_load_mw").notNull(),
  upgradeNeeded: integer("upgrade_needed").notNull().default(0),
  upgradeCostUsd: doublePrecision("upgrade_cost_usd"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chargingProfiles = pgTable("charging_profiles", {
  id: serial("id").primaryKey(),
  region: text("region").notNull(),
  hourOfDay: integer("hour_of_day").notNull(),
  dayOfWeek: integer("day_of_week").notNull(),
  avgDemandKw: doublePrecision("avg_demand_kw").notNull(),
  peakDemandKw: doublePrecision("peak_demand_kw").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertRegionSchema = createInsertSchema(regions).omit({ id: true });
export const insertEvStatSchema = createInsertSchema(evStats).omit({ id: true });
export const insertChargingRecordSchema = createInsertSchema(chargingRecords).omit({ id: true, createdAt: true });
export const insertForecastSchema = createInsertSchema(forecasts).omit({ id: true, createdAt: true });
export const insertGridCapacitySchema = createInsertSchema(gridCapacity).omit({ id: true, createdAt: true });
export const insertChargingProfileSchema = createInsertSchema(chargingProfiles).omit({ id: true, createdAt: true });
export const insertApiKeySchema = createInsertSchema(apiKeys).omit({ id: true, createdAt: true, lastUsedAt: true });

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Region = typeof regions.$inferSelect;
export type InsertRegion = z.infer<typeof insertRegionSchema>;

export type EvStat = typeof evStats.$inferSelect;
export type InsertEvStat = z.infer<typeof insertEvStatSchema>;

export type ChargingRecord = typeof chargingRecords.$inferSelect;
export type InsertChargingRecord = z.infer<typeof insertChargingRecordSchema>;

export type Forecast = typeof forecasts.$inferSelect;
export type InsertForecast = z.infer<typeof insertForecastSchema>;

export type GridCapacity = typeof gridCapacity.$inferSelect;
export type InsertGridCapacity = z.infer<typeof insertGridCapacitySchema>;

export type ChargingProfile = typeof chargingProfiles.$inferSelect;
export type InsertChargingProfile = z.infer<typeof insertChargingProfileSchema>;

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

// API Types
export type ForecastRequest = {
  region: string;
  evType: string;
  startYear: number;
  endYear: number;
};

export type DashboardStats = {
  totalEvs: number;
  totalDemand: number;
  topRegion: string;
  growthRate: number;
};

export type GridImpactAnalysis = {
  region: string;
  totalEvLoad: number;
  peakHour: number;
  peakDemandKw: number;
  capacityUtilization: number;
  upgradeNeeded: boolean;
  estimatedCost: number;
};

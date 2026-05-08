// Environmental emission constants (IPCC / IEA figures)
export const ENV = {
  AVG_ICE_EMISSIONS_TONS: 4.6,        // metric tons CO₂/year per ICE vehicle
  AVG_EV_EMISSIONS_TONS: 1.5,         // metric tons CO₂/year per EV (including electricity)
  CO2_KG_PER_TREE_PER_YEAR: 60,       // average mature tree CO₂ absorption
  GASOLINE_GALLONS_PER_ICE_PER_YEAR: 500,
} as const;

// Infrastructure planning constants (IEA / NITI Aayog benchmarks)
export const INFRA = {
  CHARGERS_PER_100_EVS: 2.5,          // minimum public charger ratio
  AVG_CHARGER_COST_USD: 50_000,       // Level 2 public charger installed cost
  AVG_SUBSTATION_COST_USD: 10_000_000,
  TRANSFORMER_COST_USD: 1_000_000,
  AVG_SUBSTATION_CAPACITY_MW: 75,
  PEAK_CONCURRENT_FACTOR: 0.20,       // 20% of EVs charging simultaneously at peak
  AVG_CHARGING_RATE_KW: 7.2,
  CAPACITY_SAFETY_MARGIN: 1.3,        // 30% headroom above peak demand
} as const;

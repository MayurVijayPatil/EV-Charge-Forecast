import { useEffect, useState, useRef } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { useStats } from "@/hooks/use-stats";
import { useForecasts } from "@/hooks/use-forecasts";
import { Loader2, MapPin, Info } from "lucide-react";

// Dynamic import of leaflet to avoid SSR issues
import "leaflet/dist/leaflet.css";
import L from "leaflet";

interface RegionData {
  region: string;
  totalEvs: number;
  totalDemand: number;
  forecastedEvs: number;
  lat: number | null;
  lon: number | null;
}

interface GeoCache {
  [region: string]: { lat: number; lon: number } | null;
}

// Geocode a single region name via Nominatim (free, no API key)
async function geocodeRegion(name: string): Promise<{ lat: number; lon: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(name)}&format=json&limit=1`;
    const res = await fetch(url, {
      headers: { "Accept-Language": "en", "User-Agent": "EVForecasterApp/1.0" },
    });
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

export default function MapView() {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const markersRef = useRef<L.CircleMarker[]>([]);

  const { data: stats } = useStats();
  const { data: forecasts } = useForecasts();

  const [geoCache, setGeoCache] = useState<GeoCache>({});
  const [geocoding, setGeocoding] = useState(false);
  const [regionData, setRegionData] = useState<RegionData[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<RegionData | null>(null);

  // Build aggregated region data from stats + forecasts
  useEffect(() => {
    if (!stats) return;

    const map = new Map<string, RegionData>();

    stats.forEach(s => {
      const existing = map.get(s.region) ?? { region: s.region, totalEvs: 0, totalDemand: 0, forecastedEvs: 0, lat: null, lon: null };
      existing.totalEvs += s.count;
      existing.totalDemand += s.chargingDemandKwh;
      map.set(s.region, existing);
    });

    forecasts?.forEach((f: any) => {
      const existing = map.get(f.region);
      if (existing) existing.forecastedEvs += f.predictedCount;
    });

    setRegionData(Array.from(map.values()));
  }, [stats, forecasts]);

  // Geocode any regions not yet cached, one per second to respect Nominatim rate limit
  useEffect(() => {
    const uncached = regionData.filter(r => !(r.region in geoCache));
    if (uncached.length === 0) return;

    setGeocoding(true);
    let i = 0;

    const tick = async () => {
      if (i >= uncached.length) {
        setGeocoding(false);
        return;
      }
      const region = uncached[i].region;
      const coords = await geocodeRegion(region);
      setGeoCache(prev => ({ ...prev, [region]: coords }));
      i++;
      setTimeout(tick, 1100); // 1 request per second
    };

    tick();
  }, [regionData]);

  // Build merged data with coords
  const mappedRegions: RegionData[] = regionData.map(r => ({
    ...r,
    lat: geoCache[r.region]?.lat ?? null,
    lon: geoCache[r.region]?.lon ?? null,
  })).filter(r => r.lat !== null && r.lon !== null);

  // Initialise Leaflet map once
  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;

    leafletMap.current = L.map(mapRef.current, {
      center: [20, 0],
      zoom: 2,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(leafletMap.current);

    return () => {
      leafletMap.current?.remove();
      leafletMap.current = null;
    };
  }, []);

  // Update circle markers whenever mapped regions change
  useEffect(() => {
    const map = leafletMap.current;
    if (!map) return;

    // Remove old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    if (mappedRegions.length === 0) return;

    const maxEvs = Math.max(...mappedRegions.map(r => r.totalEvs), 1);
    const bounds: [number, number][] = [];

    mappedRegions.forEach(r => {
      if (r.lat === null || r.lon === null) return;

      const radius = 8 + (r.totalEvs / maxEvs) * 40;
      const intensity = r.totalEvs / maxEvs;

      // Color: green (low) → blue (mid) → primary/red (high)
      const hue = Math.round(120 - intensity * 120); // 120=green, 0=red
      const color = `hsl(${hue}, 80%, 45%)`;

      const marker = L.circleMarker([r.lat, r.lon], {
        radius,
        fillColor: color,
        color: "#fff",
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.65,
      }).addTo(map);

      marker.bindPopup(`
        <div style="min-width:180px;font-family:sans-serif;">
          <p style="font-weight:700;font-size:14px;margin:0 0 6px">${r.region}</p>
          <table style="width:100%;font-size:12px;border-collapse:collapse">
            <tr><td style="color:#6b7280;padding:2px 0">Historical EVs</td><td style="text-align:right;font-weight:600">${r.totalEvs.toLocaleString()}</td></tr>
            <tr><td style="color:#6b7280;padding:2px 0">Charging Demand</td><td style="text-align:right;font-weight:600">${(r.totalDemand / 1000).toFixed(0)} MWh</td></tr>
            ${r.forecastedEvs > 0 ? `<tr><td style="color:#6b7280;padding:2px 0">Forecasted EVs</td><td style="text-align:right;font-weight:600;color:#3b82f6">${r.forecastedEvs.toLocaleString()}</td></tr>` : ""}
          </table>
        </div>
      `);

      marker.on("click", () => setSelectedRegion(r));
      markersRef.current.push(marker);
      bounds.push([r.lat, r.lon]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 6 });
    }
  }, [mappedRegions]);

  const hasStats = stats && stats.length > 0;
  const unlocatedCount = regionData.length - mappedRegions.length;

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header title="Region Map" />

        <div className="flex-1 flex flex-col overflow-hidden p-6 gap-4">

          {/* Status bar */}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-4 h-4 text-primary" />
              <span>
                {mappedRegions.length} region{mappedRegions.length !== 1 ? "s" : ""} plotted
                {geocoding && <> · <Loader2 className="w-3 h-3 animate-spin inline mx-1" />geocoding…</>}
                {!geocoding && unlocatedCount > 0 && ` · ${unlocatedCount} not found`}
              </span>
            </div>
            <div className="flex items-center gap-3 ml-auto">
              <span className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Low density</span>
              <span className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> Medium</span>
              <span className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> High density</span>
            </div>
          </div>

          <div className="flex flex-1 gap-4 min-h-0">
            {/* Map container */}
            <div className="flex-1 rounded-xl overflow-hidden border border-border shadow-sm relative">
              {!hasStats && (
                <div className="absolute inset-0 flex items-center justify-center bg-muted/60 z-[1000] rounded-xl">
                  <div className="text-center p-8">
                    <MapPin className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                    <p className="font-semibold text-lg">No data to map</p>
                    <p className="text-sm text-muted-foreground mt-1">Upload a CSV with region names to see your data on the map.</p>
                  </div>
                </div>
              )}
              <div ref={mapRef} className="w-full h-full" style={{ minHeight: "400px" }} />
            </div>

            {/* Side panel */}
            <div className="w-72 flex flex-col gap-3 overflow-y-auto">
              {selectedRegion ? (
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <MapPin className="w-4 h-4 text-primary" />
                    <h3 className="font-bold text-lg">{selectedRegion.region}</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Historical EVs</span>
                      <span className="font-bold">{selectedRegion.totalEvs.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Charging Demand</span>
                      <span className="font-bold">{(selectedRegion.totalDemand / 1000).toFixed(1)} MWh/yr</span>
                    </div>
                    {selectedRegion.forecastedEvs > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Forecasted EVs</span>
                        <span className="font-bold text-primary">{selectedRegion.forecastedEvs.toLocaleString()}</span>
                      </div>
                    )}
                    {selectedRegion.forecastedEvs > 0 && selectedRegion.totalEvs > 0 && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <p className="text-xs text-muted-foreground">Projected growth</p>
                        <p className="text-2xl font-bold text-primary mt-1">
                          {(((selectedRegion.forecastedEvs - selectedRegion.totalEvs) / selectedRegion.totalEvs) * 100).toFixed(0)}%
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-card border border-border rounded-xl p-5 text-center text-muted-foreground text-sm">
                  <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  Click a circle on the map to see region details
                </div>
              )}

              {/* Region list */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">All Regions</p>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-border">
                  {regionData.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground text-center">No regions found</p>
                  ) : (
                    regionData
                      .sort((a, b) => b.totalEvs - a.totalEvs)
                      .map(r => (
                        <button
                          key={r.region}
                          onClick={() => {
                            const mapped = mappedRegions.find(m => m.region === r.region);
                            if (mapped) setSelectedRegion(mapped);
                          }}
                          className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-muted/50 text-left transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${geoCache[r.region] ? "bg-secondary" : "bg-muted-foreground/40"}`} />
                            <span className="text-sm font-medium truncate max-w-[140px]">{r.region}</span>
                          </div>
                          <span className="text-xs text-muted-foreground font-mono">{r.totalEvs.toLocaleString()}</span>
                        </button>
                      ))
                  )}
                </div>
              </div>

              <div className="bg-muted/30 rounded-lg p-3 flex gap-2 text-xs text-muted-foreground">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>Coordinates from OpenStreetMap Nominatim. Circle size = EV count. Color = density level.</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

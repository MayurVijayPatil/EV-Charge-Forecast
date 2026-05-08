import { useState, useMemo } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { ForecastForm } from "@/components/ForecastForm";
import { useForecasts } from "@/hooks/use-forecasts";
import { useStats } from "@/hooks/use-stats";
import { Loader2, BarChart3, Table2 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

type Tab = "table" | "yoy";

export default function ForecastsPage() {
  const [tab, setTab] = useState<Tab>("table");
  const [yearA, setYearA] = useState<string>("");
  const [yearB, setYearB] = useState<string>("");

  const { data: forecasts, isLoading } = useForecasts();
  const { data: stats } = useStats();

  // All unique years from historical stats
  const availableYears = useMemo(() => {
    if (!stats) return [];
    return Array.from(new Set(stats.map(s => s.year))).sort((a, b) => a - b);
  }, [stats]);

  // Year-over-year comparison data
  const yoyData = useMemo(() => {
    if (!stats || !yearA || !yearB) return [];
    const yA = Number(yearA);
    const yB = Number(yearB);

    const regionA: Record<string, number> = {};
    const regionB: Record<string, number> = {};

    stats.forEach(s => {
      if (s.year === yA) regionA[s.region] = (regionA[s.region] || 0) + s.count;
      if (s.year === yB) regionB[s.region] = (regionB[s.region] || 0) + s.count;
    });

    const allRegions = new Set([...Object.keys(regionA), ...Object.keys(regionB)]);
    return Array.from(allRegions)
      .map(region => {
        const a = regionA[region] || 0;
        const b = regionB[region] || 0;
        const pct = a > 0 ? ((b - a) / a) * 100 : null;
        return { region, [yearA]: a, [yearB]: b, change: pct };
      })
      .sort((x, y) => (y[yearB] as number) - (x[yearB] as number));
  }, [stats, yearA, yearB]);

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header title="Forecast Models" />

        <div className="flex-1 overflow-y-auto p-8">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="xl:col-span-1">
              <div className="sticky top-8">
                <ForecastForm />
                <div className="mt-8 p-6 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 rounded-xl">
                  <h3 className="font-bold text-emerald-800 dark:text-emerald-400 mb-2">Model Information</h3>
                  <p className="text-sm text-emerald-700 dark:text-emerald-500 leading-relaxed">
                    Hybrid forecasting combining historical regression with regional adoption curves.
                    Three scenarios available: Conservative (0.75×), Moderate (1.0×), Aggressive (1.35×).
                  </p>
                </div>
              </div>
            </div>

            <div className="xl:col-span-2 space-y-6">
              {/* Tab Selector */}
              <div className="flex gap-2">
                <button
                  onClick={() => setTab("table")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    tab === "table" ? "bg-primary text-primary-foreground" : "bg-card border border-border hover:border-primary/40"
                  }`}
                >
                  <Table2 className="w-4 h-4" />
                  Forecasts Table
                </button>
                <button
                  onClick={() => setTab("yoy")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    tab === "yoy" ? "bg-primary text-primary-foreground" : "bg-card border border-border hover:border-primary/40"
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Year-over-Year
                </button>
              </div>

              {/* Forecasts Table */}
              {tab === "table" && (
                <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                        <tr>
                          <th className="px-6 py-4 font-semibold">Region</th>
                          <th className="px-6 py-4 font-semibold">Year</th>
                          <th className="px-6 py-4 font-semibold">EV Type</th>
                          <th className="px-6 py-4 font-semibold text-right">Predicted Count</th>
                          <th className="px-6 py-4 font-semibold text-right">Demand (kWh)</th>
                          <th className="px-6 py-4 font-semibold">Model</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {isLoading ? (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                              Loading data...
                            </td>
                          </tr>
                        ) : forecasts?.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                              No forecasts generated yet. Use the form to run a simulation.
                            </td>
                          </tr>
                        ) : (
                          forecasts?.map((item) => (
                            <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                              <td className="px-6 py-4 font-medium text-foreground">{item.region}</td>
                              <td className="px-6 py-4">{item.year}</td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  item.evType === "BEV"
                                    ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                                    : "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300"
                                }`}>
                                  {item.evType}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-mono">{item.predictedCount.toLocaleString()}</td>
                              <td className="px-6 py-4 text-right font-mono">{item.predictedDemandKwh.toLocaleString()}</td>
                              <td className="px-6 py-4 text-muted-foreground text-xs">{item.modelUsed}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Year-over-Year Comparison */}
              {tab === "yoy" && (
                <div className="space-y-6">
                  {availableYears.length < 2 ? (
                    <div className="bg-card border border-border rounded-xl p-12 text-center">
                      <BarChart3 className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-40" />
                      <p className="font-semibold">Need at least 2 years of data</p>
                      <p className="text-sm text-muted-foreground mt-1">Upload CSV files covering multiple years to enable year-over-year comparison.</p>
                    </div>
                  ) : (
                    <>
                      {/* Year Selectors */}
                      <div className="bg-card border border-border rounded-xl p-5">
                        <h3 className="font-semibold text-sm mb-4">Select Years to Compare</h3>
                        <div className="flex flex-wrap gap-4">
                          <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Year A (baseline)</label>
                            <select
                              value={yearA}
                              onChange={e => setYearA(e.target.value)}
                              className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                            >
                              <option value="">Select year…</option>
                              {availableYears.map(y => (
                                <option key={y} value={y}>{y}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Year B (comparison)</label>
                            <select
                              value={yearB}
                              onChange={e => setYearB(e.target.value)}
                              className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                            >
                              <option value="">Select year…</option>
                              {availableYears.map(y => (
                                <option key={y} value={y}>{y}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Chart */}
                      {yoyData.length > 0 && yearA && yearB && yearA !== yearB && (
                        <>
                          <div className="bg-card border border-border rounded-xl p-5">
                            <h3 className="font-bold mb-5">EV Count Comparison: {yearA} vs {yearB}</h3>
                            <ResponsiveContainer width="100%" height={320}>
                              <BarChart data={yoyData} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                <XAxis dataKey="region" stroke="#888" tick={{ fontSize: 11 }} />
                                <YAxis stroke="#888" tick={{ fontSize: 11 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: "8px" }} />
                                <Legend />
                                <Bar dataKey={yearA} fill="#6366f1" name={`${yearA} (baseline)`} radius={[4, 4, 0, 0]} />
                                <Bar dataKey={yearB} fill="#10b981" name={`${yearB} (comparison)`} radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>

                          {/* Change Table */}
                          <div className="bg-card border border-border rounded-xl overflow-hidden">
                            <div className="px-5 py-4 border-b border-border">
                              <h3 className="font-bold text-sm">Region-by-Region Change</h3>
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
                                  <tr>
                                    <th className="px-5 py-3 text-left">Region</th>
                                    <th className="px-5 py-3 text-right">{yearA}</th>
                                    <th className="px-5 py-3 text-right">{yearB}</th>
                                    <th className="px-5 py-3 text-right">Change</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {yoyData.map(row => (
                                    <tr key={row.region} className="hover:bg-muted/20">
                                      <td className="px-5 py-3 font-medium">{row.region}</td>
                                      <td className="px-5 py-3 text-right font-mono">{(row[yearA] as number).toLocaleString()}</td>
                                      <td className="px-5 py-3 text-right font-mono">{(row[yearB] as number).toLocaleString()}</td>
                                      <td className="px-5 py-3 text-right">
                                        {row.change === null ? (
                                          <span className="text-muted-foreground">—</span>
                                        ) : (
                                          <span className={`font-bold ${row.change >= 0 ? "text-green-500" : "text-red-500"}`}>
                                            {row.change >= 0 ? "+" : ""}{row.change.toFixed(1)}%
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

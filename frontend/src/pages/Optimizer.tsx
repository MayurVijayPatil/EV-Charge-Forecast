import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { useQuery } from "@tanstack/react-query";
import { Zap, TrendingUp, MapPin, AlertTriangle, CheckCircle, Loader2, Info } from "lucide-react";
import { motion } from "framer-motion";

interface Recommendation {
  region: string;
  totalEvs: number;
  forecastedEvs: number;
  growthRate: number;
  chargersNeeded: number;
  investmentUsd: number;
  score: number;
  priority: "HIGH" | "MEDIUM" | "LOW";
  reasons: string[];
}

const PRIORITY_STYLES = {
  HIGH: { badge: "bg-red-500/15 text-red-400 border-red-500/30", dot: "bg-red-500", label: "High Priority" },
  MEDIUM: { badge: "bg-amber-500/15 text-amber-400 border-amber-500/30", dot: "bg-amber-500", label: "Medium Priority" },
  LOW: { badge: "bg-green-500/15 text-green-400 border-green-500/30", dot: "bg-green-500", label: "Low Priority" },
};

export default function Optimizer() {
  const { data, isLoading, error } = useQuery<{ recommendations: Recommendation[] }>({
    queryKey: ["/api/optimizer/recommendations"],
    queryFn: async () => {
      const res = await fetch("/api/optimizer/recommendations");
      if (!res.ok) throw new Error("Failed to fetch recommendations");
      return res.json();
    },
  });

  const recommendations = data?.recommendations ?? [];
  const highCount = recommendations.filter(r => r.priority === "HIGH").length;
  const totalChargers = recommendations.reduce((s, r) => s + r.chargersNeeded, 0);
  const totalInvestment = recommendations.reduce((s, r) => s + r.investmentUsd, 0);

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header title="Station Optimizer" />

        <div className="flex-1 overflow-y-auto p-8">
          {/* Description */}
          <div className="mb-8 p-5 rounded-xl bg-primary/5 border border-primary/20 flex gap-3">
            <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">AI-Powered Charging Station Placement Optimizer</p>
              <p className="text-sm text-muted-foreground mt-1">
                Scores each region using EV density (35%), charging demand intensity (30%), and growth rate (35%)
                to recommend where to deploy charging infrastructure first.
              </p>
            </div>
          </div>

          {/* Summary Cards */}
          {recommendations.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { label: "Regions Analyzed", value: recommendations.length, icon: MapPin, color: "text-blue-400" },
                { label: "High Priority", value: highCount, icon: AlertTriangle, color: "text-red-400" },
                { label: "Chargers Needed", value: totalChargers.toLocaleString(), icon: Zap, color: "text-amber-400" },
                { label: "Total Investment", value: `$${(totalInvestment / 1_000_000).toFixed(1)}M`, icon: TrendingUp, color: "text-green-400" },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="bg-card border border-border rounded-xl p-5">
                  <Icon className={`w-5 h-5 mb-3 ${color}`} />
                  <p className="text-2xl font-bold">{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Loading / Empty / Results */}
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="text-center py-16 text-destructive">Failed to load recommendations.</div>
          ) : recommendations.length === 0 ? (
            <div className="text-center py-20 bg-card border border-border rounded-xl">
              <Zap className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-40" />
              <p className="text-lg font-semibold">No data to analyze</p>
              <p className="text-sm text-muted-foreground mt-2">Upload a CSV with EV statistics to get placement recommendations.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-lg font-bold mb-4">Ranked Recommendations</h2>
              {recommendations.map((r, idx) => {
                const style = PRIORITY_STYLES[r.priority];
                return (
                  <motion.div
                    key={r.region}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="bg-card border border-border rounded-xl p-5"
                  >
                    <div className="flex flex-wrap items-start gap-4">
                      {/* Rank + Name */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="text-2xl font-bold text-muted-foreground w-8 text-right flex-shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-lg truncate">{r.region}</p>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {r.reasons.map(reason => (
                              <span key={reason} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                                {reason}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Priority Badge */}
                      <span className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-bold border ${style.badge}`}>
                        <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${style.dot}`} />
                        {style.label}
                      </span>
                    </div>

                    {/* Score Bar */}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Priority Score</span>
                        <span className="font-bold text-foreground">{r.score}/100</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${r.score}%` }}
                        />
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                      {[
                        { label: "Current EVs", value: r.totalEvs.toLocaleString() },
                        { label: "Forecasted EVs", value: r.forecastedEvs > 0 ? r.forecastedEvs.toLocaleString() : "—" },
                        { label: "Growth Rate", value: `${r.growthRate.toFixed(1)}% p.a.` },
                        { label: "Chargers Needed", value: r.chargersNeeded.toLocaleString(), highlight: true },
                      ].map(({ label, value, highlight }) => (
                        <div key={label} className="bg-muted/30 rounded-lg p-3">
                          <p className="text-xs text-muted-foreground mb-1">{label}</p>
                          <p className={`font-bold ${highlight ? "text-primary" : ""}`}>{value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Investment */}
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                        Estimated infrastructure investment
                      </span>
                      <span className="font-bold text-green-400">
                        ${(r.investmentUsd / 1_000_000).toFixed(2)}M
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

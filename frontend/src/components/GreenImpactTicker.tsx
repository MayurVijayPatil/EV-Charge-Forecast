import { Leaf, Wind, TreeDeciduous } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { ENV } from "@shared/constants";

export function GreenImpactTicker() {
    const { data: dashboardStats } = useQuery({
        queryKey: [api.dashboard.stats.path],
        queryFn: async () => {
            const res = await fetch(api.dashboard.stats.path);
            if (!res.ok) throw new Error("Failed to fetch stats");
            return res.json();
        },
    });

    const totalEvs: number = dashboardStats?.totalEvs ?? 0;

    const co2SavedTons = totalEvs * (ENV.AVG_ICE_EMISSIONS_TONS - ENV.AVG_EV_EMISSIONS_TONS);
    const co2SavedKg = co2SavedTons * 1000;
    const treesEquivalent = Math.floor(co2SavedKg / ENV.CO2_KG_PER_TREE_PER_YEAR);

    const hasData = totalEvs > 0;

    return (
        <div className="w-full mb-6">
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-emerald-500/10 via-green-500/5 to-emerald-500/10 border border-emerald-500/20 shadow-sm">
                <div className="absolute inset-0 bg-emerald-500/5" />

                <div className="relative flex flex-col sm:flex-row items-center justify-between px-6 py-4 gap-4">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-full">
                            <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-0.5">
                                Cumulative Environmental Impact
                            </p>
                            {hasData ? (
                                <div className="flex items-baseline gap-2 font-mono">
                                    <span className="text-2xl font-bold text-foreground">
                                        {co2SavedKg.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                    </span>
                                    <span className="text-sm text-muted-foreground">kg CO₂ reduced / year</span>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">Upload EV data to see environmental impact</p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-6 sm:gap-8 px-4 sm:border-l border-emerald-500/20">
                        <div className="flex items-center gap-3">
                            <TreeDeciduous className="w-5 h-5 text-green-600 dark:text-green-500/80" />
                            <div className="flex flex-col">
                                <span className="text-lg font-bold leading-none text-foreground">
                                    {hasData ? treesEquivalent.toLocaleString() : "—"}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-medium uppercase mt-1">Trees Equivalent</span>
                            </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-3">
                            <Wind className="w-5 h-5 text-sky-500/80" />
                            <div className="flex flex-col">
                                <span className="text-lg font-bold leading-none text-foreground">
                                    {hasData ? totalEvs.toLocaleString() : "—"}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-medium uppercase mt-1">EVs Tracked</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="absolute bottom-0 left-0 h-0.5 w-full bg-emerald-500/20" />
            </div>
        </div>
    );
}

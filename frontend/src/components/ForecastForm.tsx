import { useForm } from "react-hook-form";
import { useRegions } from "@/hooks/use-regions";
import { useGenerateForecast } from "@/hooks/use-forecasts";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Wand2, TrendingDown, Minus, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@shared/routes";

const formSchema = api.forecasts.generate.input;
type FormData = z.infer<typeof formSchema>;

const SCENARIOS = [
  {
    value: "conservative" as const,
    label: "Conservative",
    desc: "75% of trend — cautious policy environment",
    icon: TrendingDown,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800",
    activeBg: "bg-amber-500 text-white border-amber-500",
  },
  {
    value: "moderate" as const,
    label: "Moderate",
    desc: "100% of trend — base case",
    icon: Minus,
    color: "text-primary",
    bg: "bg-primary/5 border-primary/20",
    activeBg: "bg-primary text-primary-foreground border-primary",
  },
  {
    value: "aggressive" as const,
    label: "Aggressive",
    desc: "135% of trend — strong incentives",
    icon: TrendingUp,
    color: "text-secondary",
    bg: "bg-secondary/5 border-secondary/20",
    activeBg: "bg-secondary text-secondary-foreground border-secondary",
  },
];

export function ForecastForm() {
  const { data: regions } = useRegions();
  const { mutate: generate, isPending } = useGenerateForecast();
  const { toast } = useToast();

  const { data: evTypes } = useQuery<string[]>({
    queryKey: ["/api/stats/ev-types"],
    queryFn: async () => {
      const res = await fetch("/api/stats/ev-types");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      evType: "",
      startYear: new Date().getFullYear(),
      endYear: new Date().getFullYear() + 10,
      scenario: "moderate",
    }
  });

  const selectedScenario = form.watch("scenario");

  const onSubmit = (data: FormData) => {
    generate(data, {
      onSuccess: () => {
        toast({ title: "Forecast generated", description: `${data.scenario?.charAt(0).toUpperCase()}${data.scenario?.slice(1)} scenario forecast saved.` });
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="dashboard-card p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-secondary/10 rounded-lg text-secondary">
          <Wand2 className="w-5 h-5" />
        </div>
        <h3 className="font-display font-bold text-lg">Generate New Forecast</h3>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <label className="text-sm font-medium">Region</label>
          <select
            {...form.register("region")}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            <option value="">Select Region</option>
            {regions?.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          {form.formState.errors.region && <p className="text-xs text-destructive">{form.formState.errors.region.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">EV Type</label>
          <select
            {...form.register("evType")}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            <option value="">Select EV Type</option>
            {evTypes && evTypes.length > 0
              ? evTypes.map(t => <option key={t} value={t}>{t}</option>)
              : (
                <>
                  <option value="BEV">BEV</option>
                  <option value="PHEV">PHEV</option>
                </>
              )
            }
          </select>
          {form.formState.errors.evType && <p className="text-xs text-destructive">{form.formState.errors.evType.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Start Year</label>
            <input
              type="number"
              {...form.register("startYear", { valueAsNumber: true })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">End Year</label>
            <input
              type="number"
              {...form.register("endYear", { valueAsNumber: true })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            {form.formState.errors.endYear && <p className="text-xs text-destructive">{form.formState.errors.endYear.message}</p>}
          </div>
        </div>

        {/* Scenario Selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Growth Scenario</label>
          <div className="grid grid-cols-3 gap-2">
            {SCENARIOS.map(s => {
              const isActive = selectedScenario === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => form.setValue("scenario", s.value)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-lg border text-xs font-medium transition-all ${isActive ? s.activeBg : `${s.bg} hover:border-primary/40`}`}
                >
                  <s.icon className={`w-4 h-4 ${isActive ? "" : s.color}`} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {SCENARIOS.find(s => s.value === selectedScenario)?.desc}
          </p>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/25 hover:bg-primary/90 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
        >
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Run Simulation"}
        </button>
      </form>
    </div>
  );
}

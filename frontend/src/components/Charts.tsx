import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from "recharts";
import { EvStat, Forecast } from "@shared/schema";

interface AdoptionTrendChartProps {
  historical: EvStat[];
  forecast: Forecast[];
}

export function AdoptionTrendChart({ historical, forecast }: AdoptionTrendChartProps) {
  // Aggregate historical by year (sum across all regions and EV types)
  const historicalByYear = new Map<number, number>();
  historical.forEach(h => {
    historicalByYear.set(h.year, (historicalByYear.get(h.year) || 0) + h.count);
  });

  // Aggregate forecast by year
  const forecastByYear = new Map<number, number>();
  forecast.forEach(f => {
    forecastByYear.set(f.year, (forecastByYear.get(f.year) || 0) + f.predictedCount);
  });

  // Merge into a unified sorted dataset, keeping series separate
  const allYears = new Set([...Array.from(historicalByYear.keys()), ...Array.from(forecastByYear.keys())]);
  const data = Array.from(allYears).sort((a, b) => a - b).map(year => ({
    year,
    historical: historicalByYear.get(year) ?? null,
    forecast: forecastByYear.get(year) ?? null,
  }));

  if (data.length === 0) {
    return (
      <div className="h-[400px] flex items-center justify-center text-muted-foreground">
        No data available. Upload EV statistics or generate a forecast to see trends.
      </div>
    );
  }

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorHistorical" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
            </linearGradient>
            <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(var(--secondary))" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="hsl(var(--secondary))" stopOpacity={0.1}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}
          />
          <Tooltip
            contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
            itemStyle={{ color: 'hsl(var(--foreground))' }}
            formatter={(value: any) => [value?.toLocaleString() ?? '—', '']}
          />
          <Legend />
          <Area
            type="monotone"
            dataKey="historical"
            name="Historical (EVs)"
            stroke="hsl(var(--primary))"
            fillOpacity={1}
            fill="url(#colorHistorical)"
            strokeWidth={2}
            connectNulls={false}
            dot={{ r: 3 }}
          />
          <Area
            type="monotone"
            dataKey="forecast"
            name="Forecast (EVs)"
            stroke="hsl(var(--secondary))"
            fillOpacity={1}
            fill="url(#colorForecast)"
            strokeWidth={2}
            strokeDasharray="5 5"
            connectNulls={false}
            dot={{ r: 3 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface DemandChartProps {
  data: (EvStat | Forecast)[];
}

export function DemandChart({ data }: DemandChartProps) {
  // Aggregate demand by year across all regions/types
  const byYear = new Map<number, { historical: number | null; forecast: number | null }>();

  data.forEach(item => {
    const year = item.year;
    const isHistorical = 'chargingDemandKwh' in item;
    const demand = isHistorical ? (item as EvStat).chargingDemandKwh : (item as Forecast).predictedDemandKwh;

    const existing = byYear.get(year) || { historical: null, forecast: null };
    if (isHistorical) {
      existing.historical = (existing.historical || 0) + demand;
    } else {
      existing.forecast = (existing.forecast || 0) + demand;
    }
    byYear.set(year, existing);
  });

  const chartData = Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, vals]) => ({ year, ...vals }));

  if (chartData.length === 0) {
    return (
      <div className="h-[400px] flex items-center justify-center text-muted-foreground">
        No demand data available.
      </div>
    );
  }

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis
            dataKey="year"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}
          />
          <Tooltip
            cursor={{ fill: 'hsl(var(--muted))', opacity: 0.2 }}
            contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
            formatter={(value: any) => [`${value?.toLocaleString() ?? '—'} kWh`, '']}
          />
          <Legend />
          <Bar
            dataKey="historical"
            name="Historical Demand (kWh)"
            fill="hsl(var(--primary))"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="forecast"
            name="Forecast Demand (kWh)"
            fill="hsl(var(--secondary))"
            radius={[4, 4, 0, 0]}
            opacity={0.8}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

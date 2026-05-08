import { Link, useLocation } from "wouter";
import { BarChart3, Upload, PieChart, Home, Activity, Zap, Menu, X, Map, Settings, Shield } from "lucide-react";
import { clsx } from "clsx";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";

export function Sidebar() {
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user } = useUser();
  const [currentTime, setCurrentTime] = useState(() =>
    new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Live system health check
  const { data: health, isError } = useQuery({
    queryKey: ["/api/health"],
    queryFn: () => fetch("/api/health").then(r => r.json()),
    refetchInterval: 30000,
    staleTime: 20000,
    retry: false,
  });

  const systemOk = !isError && health?.status === "ok";
  const statusLabel = systemOk ? "Operational" : isError ? "Offline" : "Checking...";
  const statusColor = systemOk ? "text-emerald-600 dark:text-emerald-400" : isError ? "text-red-500" : "text-amber-500";
  const dotColor = systemOk ? "bg-emerald-500" : isError ? "bg-red-500" : "bg-amber-500";

  const navItems = [
    { label: "Dashboard", href: "/", icon: Home },
    { label: "Forecasts", href: "/forecasts", icon: Activity },
    { label: "Grid Impact", href: "/grid-impact", icon: Zap },
    { label: "Region Map", href: "/map", icon: Map },
    { label: "Optimizer", href: "/optimizer", icon: BarChart3 },
    { label: "Data Upload", href: "/upload", icon: Upload },
    { label: "Reports", href: "/reports", icon: PieChart },
    { label: "Settings & API", href: "/settings", icon: Settings },
    ...(user?.isAdmin ? [{ label: "Admin", href: "/admin", icon: Shield }] : []),
  ];

  return (
    <>
      <button
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-card rounded-md shadow-md border border-border text-foreground"
        onClick={() => setIsMobileOpen(true)}
      >
        <Menu className="w-6 h-6" />
      </button>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside className={clsx(
        "bg-card border-r border-border h-screen flex-col overflow-y-auto",
        "md:sticky md:top-0 md:flex md:w-64",
        isMobileOpen ? "fixed inset-y-0 left-0 z-50 w-64 flex shadow-xl" : "hidden"
      )}>
        <div className="p-6 border-b border-border flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-6 h-6" fill="white">
                <polygon points="13,2 3,14 12,14 11,22 21,10 12,10" />
              </svg>
            </div>
            <div>
              <h1 className="font-display font-bold text-xl leading-none">EV Forecaster</h1>
              <p className="text-xs text-muted-foreground mt-1">Gov Analytics Platform</p>
            </div>
          </div>
          <button
            className="md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setIsMobileOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setIsMobileOpen(false)} className={clsx(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 font-medium text-sm",
                isActive
                  ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}>
                <item.icon className={clsx("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border mt-auto">
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">System Status</p>
            <div className={clsx("flex items-center gap-2 text-sm font-medium", statusColor)}>
              <span className={clsx("w-2 h-2 rounded-full", dotColor, systemOk && "animate-pulse")} />
              {statusLabel}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {systemOk ? `DB connected · ` : ""}{currentTime}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

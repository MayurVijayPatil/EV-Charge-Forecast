import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { useQuery } from "@tanstack/react-query";
import { Users, Database, TrendingUp, UserCheck, ShieldAlert, Loader2 } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { motion } from "framer-motion";

interface AdminStats {
  totalUsers: number;
  totalUploads: number;
  totalForecasts: number;
  usersWithData: number;
}

export default function Admin() {
  const { user } = useUser();

  const { data: stats, isLoading, error } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/stats");
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message);
      }
      return res.json();
    },
    retry: false,
  });

  const isForbidden = error?.message === "Admin access required.";

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header title="Admin Dashboard" />

        <div className="flex-1 overflow-y-auto p-8">
          {isForbidden ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <ShieldAlert className="w-16 h-16 text-destructive mb-4" />
              <h2 className="text-2xl font-bold mb-2">Admin Access Required</h2>
              <p className="text-muted-foreground">Your account does not have admin privileges.</p>
              <p className="text-sm text-muted-foreground mt-1">Contact the platform administrator to request access.</p>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="mb-8 flex items-center gap-3">
                <div className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold border border-primary/20">
                  ADMIN
                </div>
                <p className="text-sm text-muted-foreground">Platform-wide statistics — visible to admins only</p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {[
                  { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
                  { label: "Users with Data", value: stats?.usersWithData ?? 0, icon: UserCheck, color: "text-green-400", bg: "bg-green-500/10" },
                  { label: "Total EV Records", value: stats?.totalUploads ?? 0, icon: Database, color: "text-purple-400", bg: "bg-purple-500/10" },
                  { label: "Total Forecasts", value: stats?.totalForecasts ?? 0, icon: TrendingUp, color: "text-amber-400", bg: "bg-amber-500/10" },
                ].map(({ label, value, icon: Icon, color, bg }, idx) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    className="bg-card border border-border rounded-xl p-6"
                  >
                    <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center mb-4`}>
                      <Icon className={`w-5 h-5 ${color}`} />
                    </div>
                    <p className="text-3xl font-bold">{value.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground mt-1">{label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Platform Health */}
              <div className="bg-card border border-border rounded-xl p-6 mb-6">
                <h3 className="font-bold mb-5">Platform Health</h3>
                <div className="space-y-4">
                  {[
                    {
                      label: "User Activation Rate",
                      value: stats && stats.totalUsers > 0
                        ? Math.round((stats.usersWithData / stats.totalUsers) * 100)
                        : 0,
                      suffix: "%",
                      color: "bg-green-500",
                    },
                    {
                      label: "Avg Records per Active User",
                      value: stats && stats.usersWithData > 0
                        ? Math.round(stats.totalUploads / stats.usersWithData)
                        : 0,
                      suffix: " rows",
                      color: "bg-blue-500",
                    },
                    {
                      label: "Avg Forecasts per Active User",
                      value: stats && stats.usersWithData > 0
                        ? Math.round(stats.totalForecasts / stats.usersWithData)
                        : 0,
                      suffix: " forecasts",
                      color: "bg-purple-500",
                    },
                  ].map(({ label, value, suffix, color }) => (
                    <div key={label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-bold">{value}{suffix}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${color}`}
                          style={{ width: `${Math.min(100, suffix === "%" ? value : Math.min(100, value / 100 * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Info Box */}
              <div className="bg-muted/30 rounded-xl p-5 text-sm text-muted-foreground">
                <p className="font-semibold text-foreground mb-1">Logged in as: {user?.name}</p>
                <p>Admin accounts are designated at the database level. To grant admin access to a user, set <code className="font-mono bg-background px-1 rounded">is_admin = true</code> in the <code className="font-mono bg-background px-1 rounded">users</code> table.</p>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

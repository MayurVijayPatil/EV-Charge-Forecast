import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Key, Plus, Trash2, Copy, CheckCheck, Loader2, Eye, EyeOff, Code, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

interface ApiKeyRecord {
  id: number;
  name: string;
  key: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState<{ id: number; key: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const { data: keys = [], isLoading } = useQuery<ApiKeyRecord[]>({
    queryKey: ["/api/keys"],
    queryFn: async () => {
      const res = await fetch("/api/keys");
      if (!res.ok) throw new Error("Failed to load keys");
      return res.json();
    },
  });

  const { mutate: createKey, isPending: isCreating } = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message);
      }
      return res.json() as Promise<ApiKeyRecord>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/keys"] });
      setNewKeyName("");
      setRevealedKey({ id: data.id, key: data.key });
      toast({ title: "API Key Created", description: "Copy it now — it won't be shown again." });
    },
    onError: (err) => {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    },
  });

  const { mutate: deleteKey, isPending: isDeleting } = useMutation({
    mutationFn: async (keyId: number) => {
      const res = await fetch(`/api/keys/${keyId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete key");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/keys"] });
      setDeleteConfirm(null);
      toast({ title: "Key Deleted" });
    },
  });

  const copyKey = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header title="Settings & API" />

        <div className="flex-1 overflow-y-auto p-8 max-w-3xl">
          {/* API Keys Section */}
          <div className="mb-10">
            <div className="flex items-center gap-2 mb-2">
              <Key className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">API Keys</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              Use API keys to query your forecast data programmatically from external systems.
            </p>

            {/* Create Key */}
            <div className="bg-card border border-border rounded-xl p-5 mb-6">
              <h3 className="font-semibold text-sm mb-3">Create New Key</h3>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Key name (e.g. Dashboard Integration)"
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && newKeyName.trim() && createKey(newKeyName)}
                  className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  onClick={() => newKeyName.trim() && createKey(newKeyName)}
                  disabled={isCreating || !newKeyName.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create
                </button>
              </div>
            </div>

            {/* Revealed Key Banner */}
            <AnimatePresence>
              {revealedKey && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                    <p className="text-sm font-semibold text-amber-400">Save this key — it will only be shown once</p>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <code className="flex-1 text-xs font-mono bg-background px-3 py-2 rounded-lg border border-border break-all">
                      {revealedKey.key}
                    </code>
                    <button
                      onClick={() => copyKey(revealedKey.key)}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold"
                    >
                      {copied ? <CheckCheck className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <button
                      onClick={() => setRevealedKey(null)}
                      className="flex-shrink-0 px-3 py-2 bg-muted rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground"
                    >
                      Dismiss
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Keys List */}
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : keys.length === 0 ? (
                <div className="text-center p-10 text-muted-foreground">
                  <Key className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No API keys yet. Create one above.</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {keys.map(k => (
                    <div key={k.id} className="flex items-center gap-4 px-5 py-4">
                      <Key className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">{k.name}</p>
                        <p className="text-xs text-muted-foreground font-mono mt-0.5">{k.key}</p>
                      </div>
                      <div className="text-right text-xs text-muted-foreground flex-shrink-0">
                        <p>Created {new Date(k.createdAt).toLocaleDateString()}</p>
                        {k.lastUsedAt && <p>Used {new Date(k.lastUsedAt).toLocaleDateString()}</p>}
                      </div>
                      {deleteConfirm === k.id ? (
                        <div className="flex gap-2">
                          <button onClick={() => deleteKey(k.id)} disabled={isDeleting}
                            className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 font-semibold">
                            {isDeleting ? "..." : "Confirm"}
                          </button>
                          <button onClick={() => setDeleteConfirm(null)}
                            className="px-2 py-1 text-xs bg-muted rounded text-muted-foreground hover:text-foreground">
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => setDeleteConfirm(k.id)}
                          className="p-2 hover:bg-destructive/10 hover:text-destructive rounded-lg transition-colors text-muted-foreground">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* API Documentation */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Code className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">API Documentation</h2>
            </div>

            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-5">
                <p className="text-sm font-semibold mb-3">GET /api/v1/forecasts</p>
                <p className="text-xs text-muted-foreground mb-3">
                  Query your forecast data from any external system.
                </p>

                <div className="space-y-3">
                  {[
                    { label: "All forecasts", code: `curl "https://your-domain.com/api/v1/forecasts?apiKey=YOUR_KEY"` },
                    { label: "Filter by region", code: `curl "https://your-domain.com/api/v1/forecasts?apiKey=YOUR_KEY&region=Punjab"` },
                    { label: "Filter by EV type", code: `curl "https://your-domain.com/api/v1/forecasts?apiKey=YOUR_KEY&evType=BEV"` },
                  ].map(({ label, code }) => (
                    <div key={label}>
                      <p className="text-xs text-muted-foreground mb-1">{label}</p>
                      <pre className="text-xs bg-background border border-border rounded-lg p-3 overflow-x-auto font-mono">{code}</pre>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <p className="text-xs text-muted-foreground mb-1">Response format</p>
                  <pre className="text-xs bg-background border border-border rounded-lg p-3 overflow-x-auto font-mono">{`{
  "success": true,
  "count": 12,
  "data": [
    {
      "region": "Punjab",
      "year": 2027,
      "evType": "BEV",
      "predictedCount": 45230,
      "predictedDemandKwh": 135690000,
      "model": "Linear Regression · Moderate Scenario"
    }
  ]
}`}</pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

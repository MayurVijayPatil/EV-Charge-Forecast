import { type Express } from "express";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";

const viteLogger = createLogger();

export async function setupVite(server: Server, app: Express) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server, path: "/vite-hmr" },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        // Windows EPERM rename fix: manually copy deps_temp -> deps when atomic rename is blocked
        if (msg.includes("EPERM") && msg.includes("deps_temp")) {
          // Strip ANSI codes before regex matching
          const clean = msg.replace(/\x1b\[[0-9;]*m/g, "");
          const match = clean.match(/rename '([^']+deps_temp[^']+)' -> '([^']+)'/);
          if (match) {
            const src = match[1].trim();
            const dst = match[2].trim();
            try {
              if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
              fs.cpSync(src, dst, { recursive: true });
              fs.rmSync(src, { recursive: true, force: true });
              console.log("[vite] Windows EPERM workaround: deps cache moved successfully");
            } catch (e2) { console.log("[vite] EPERM fallback also failed:", e2); }
          }
          return;
        }
        if (!msg.includes("EPERM") && !msg.includes("error while updating dependencies")) {
          process.exit(1);
        }
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);

  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "frontend",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

import { build } from "esbuild";
import { execSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

// 1. Build the React client with Vite
console.log("Building client...");
execSync("npx vite build", { cwd: root, stdio: "inherit" });

// 2. Bundle the Express server with esbuild (ESM output, dev-only files excluded)
console.log("Building server...");
await build({
  entryPoints: [path.join(root, "backend/index.ts")],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: path.join(root, "dist/index.js"),
  packages: "external",
  // server/vite.ts and vite.config.ts are dev-only; never loaded in production
  external: ["./vite", "./vite.js", "../vite.config", "../vite.config.js"],
  sourcemap: true,
});

console.log("Build complete. Run: npm start");

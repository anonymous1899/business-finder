import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (command === "build" && mode === "production") {
    const url = new URL(env.VITE_API_BASE_URL || "http://localhost");
    if (
      url.protocol !== "https:" ||
      ["localhost", "127.0.0.1", "10.0.2.2"].includes(url.hostname)
    ) {
      throw new Error(
        "A public HTTPS VITE_API_BASE_URL is required for a release. Use build:debug for local preview.",
      );
    }
    for (const key of [
      "VITE_FIREBASE_API_KEY",
      "VITE_FIREBASE_AUTH_DOMAIN",
      "VITE_FIREBASE_PROJECT_ID",
      "VITE_FIREBASE_APP_ID",
    ]) {
      if (!env[key]) throw new Error(`Missing public configuration: ${key}`);
    }
  }
  return {
    base: "./",
    server: { port: 5173, strictPort: true },
    build: { sourcemap: false },
  };
});

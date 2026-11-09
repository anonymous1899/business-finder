import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "com.businessfinder.app",
  appName: "Business Finder",
  webDir: "dist",
  backgroundColor: "#f4f6fa",
  loggingBehavior: "debug",
  ios: { contentInset: "automatic" },
  android: { allowMixedContent: false },
};
export default config;

import { networkInterfaces } from "node:os";
import { writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(
    (a) =>
      a &&
      a.family === "IPv4" &&
      !a.internal &&
      !a.address.startsWith("169.254."),
  );
const address = process.env.BF_LAN_IP || addresses[0]?.address;
if (!address)
  throw new Error("Connect the computer to Wi-Fi first, or set BF_LAN_IP.");
const api = process.env.EXPO_PUBLIC_API_BASE_URL || `http://${address}:4322`;
writeFileSync(".env.local", `EXPO_PUBLIC_API_BASE_URL=${api}\n`);
console.log(
  `Backend: ${api}\nConnect your phone to the same Wi-Fi. Keep the backend and worker running.`,
);
const child = spawn(
  process.execPath,
  ["node_modules/expo/bin/cli", "start", "--lan", "--port", "8081"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      EXPO_PUBLIC_API_BASE_URL: api,
      REACT_NATIVE_PACKAGER_HOSTNAME: address,
    },
  },
);
child.on("exit", (code) => process.exit(code || 0));

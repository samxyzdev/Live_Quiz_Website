import { networkInterfaces } from "node:os";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Prefer a Wi-Fi or Ethernet adapter over a VPN or container bridge.
function lanAddress() {
  const adapters = Object.entries(networkInterfaces());
  const physical = /^(en|eth|wl|wi-fi|ethernet)/i;
  adapters.sort(
    ([a], [b]) => Number(physical.test(b)) - Number(physical.test(a)),
  );
  for (const [, addresses] of adapters) {
    const address = addresses?.find(
      (entry) =>
        entry.family === "IPv4" &&
        !entry.internal &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address),
    );
    if (address) return address.address;
  }
  return "";
}

export default defineConfig(({ command }) => ({
  plugins: [tailwindcss(), reactRouter()],
  resolve: { tsconfigPaths: true },
  define: {
    "import.meta.env.QUIZ_LAN_IP": JSON.stringify(
      command === "serve" ? lanAddress() : "",
    ),
  },
  server: {
    host: true,
    proxy: {
      "/api/v1": {
        target: process.env.QUIZ_API_TARGET ?? "http://127.0.0.1:3000",
        ws: true,
      },
    },
  },
}));

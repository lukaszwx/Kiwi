import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./testes",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:3010",
    launchOptions: process.env.CHROMIUM_CAMINHO ? { executablePath: process.env.CHROMIUM_CAMINHO } : {}
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3010",
    url: "http://127.0.0.1:3010",
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});

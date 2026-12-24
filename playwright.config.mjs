// Pruebas en un navegador real contra un Supabase simulado: npm run test:e2e
// Los fallos de red se activan en el servidor, así que las pruebas van de una en una.
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:5199",
    browserName: "chromium",
    launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {},
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/support/server.mjs --web",
    url: "http://127.0.0.1:5199",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});

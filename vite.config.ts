import { defineConfig } from "vitest/config";

export default defineConfig({
  server: { host: true, port: 5180 },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});

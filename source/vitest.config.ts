import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { yamlPlugin } from "./yaml-plugin";

const root = import.meta.dirname;

export default defineConfig({
  plugins: [yamlPlugin(), react()],
  resolve: {
    alias: {
      "@": path.resolve(root, "client", "src"),
      "@shared": path.resolve(root, "shared"),
      "@collector": path.resolve(root, "collector"),
      "@profil": path.resolve(root, "profil"),
    },
  },
  test: {
    root,
    include: ["collector/**/*.test.ts", "shared/**/*.test.ts", "client/src/**/*.test.{ts,tsx}", "distillation/**/*.test.ts"],
    environment: "node",
  },
});

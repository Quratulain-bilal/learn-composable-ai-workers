import { defineConfig } from "cf/config";

export default defineConfig(() => ({
  worker: {
    name: "bricks-step-02-sources",
    compatibilityDate: "2026-12-21",
    entrypoint: "sources/src/index.ts",
    observability: {
      enabled: true,
    },
  },
}));

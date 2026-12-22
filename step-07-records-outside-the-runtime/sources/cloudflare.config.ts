import { defineConfig } from "cf/config";

export default defineConfig(() => ({
  worker: {
    name: "bricks-step-07-sources",
    compatibilityDate: "2026-12-22",
    entrypoint: "sources/src/index.ts",
    observability: {
      enabled: true,
    },
  },
}));

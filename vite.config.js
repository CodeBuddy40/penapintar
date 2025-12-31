import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "https://magma-api.biz.id",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, "/ai/deepseek?prompt="),
        timeout: 60000,
      },
    },
  },
});

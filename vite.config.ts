import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig(({ command }) => {
  const isServe = command === "serve";

  return {
    plugins: [react()],
    ...(isServe
      ? {
          root: "examples",
          resolve: {
            alias: {
              "@pc2/mui-dashboard": resolve(__dirname, "src"),
            },
          },
        }
      : {
          build: {
            lib: {
              entry: resolve(__dirname, "src/index.tsx"),
              name: "MuiDashboard",
              formats: ["es", "cjs"],
              fileName: (fmt) => (fmt === "es" ? "index.esm.js" : "index.cjs"),
            },
            rollupOptions: {
              external: ["react", "react-dom"],
              output: {
                globals: { react: "React", "react-dom": "ReactDOM" },
              },
            },
          },
        }),
  };
});

import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://genomebasin.co",
  output: "static",
  trailingSlash: "always",
  server: { port: 3320 },
  vite: { server: { strictPort: true } },
  integrations: [sitemap()],
  fonts: [
    {
      name: "Aileron",
      cssVariable: "--font-display",
      provider: fontProviders.fontsource(),
      weights: [700],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["sans-serif"],
    },
    {
      name: "Atkinson Hyperlegible",
      cssVariable: "--font-body",
      provider: fontProviders.fontsource(),
      weights: [400, 700],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["sans-serif"],
    },
  ],
});

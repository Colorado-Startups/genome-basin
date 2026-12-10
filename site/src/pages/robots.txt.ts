import type { APIRoute } from "astro";

export const ROBOTS_TXT = [
  "User-agent: *",
  "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
  "Allow: /",
  "",
  "Sitemap: https://genomebasin.co/sitemap-index.xml",
  "",
].join("\n");

export const GET: APIRoute = () =>
  new Response(ROBOTS_TXT, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

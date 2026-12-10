import type { APIRoute } from "astro";

const SECURITY_TXT = [
  "Contact: https://github.com/Colorado-Startups/genome-basin/security/advisories/new",
  "Expires: 2027-12-09T00:00:00Z",
  "Preferred-Languages: en",
  "Canonical: https://genomebasin.co/.well-known/security.txt",
  "Policy: https://github.com/Colorado-Startups/genome-basin/blob/main/SECURITY.md",
  "",
].join("\n");

export const GET: APIRoute = () =>
  new Response(SECURITY_TXT, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

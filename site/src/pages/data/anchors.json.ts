import type { APIRoute } from "astro";
import { buildDataBundle } from "../../lib/data";

export const GET: APIRoute = () =>
  new Response(buildDataBundle().anchorsJson, {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });

import type { APIRoute } from "astro";
import { buildTwins } from "../../lib/twins";

const twins = buildTwins();
const paramFromTwinPath = (path: string) => path.replace(/^\/|\/?index\.md$/g, "") || undefined;

export const getStaticPaths = () =>
  [...twins.keys()].map((path) => ({
    params: { path: paramFromTwinPath(path) },
  }));

export const GET: APIRoute = ({ params }) => {
  const key = `/${params.path ? `${params.path}/` : ""}index.md`;
  const body = twins.get(key);
  if (!body) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};

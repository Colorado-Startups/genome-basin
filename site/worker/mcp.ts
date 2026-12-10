import {
  createMcpHandler,
  localhostAllowedHostnames,
  McpServer,
  originValidationResponse,
} from "@modelcontextprotocol/server";
import * as z from "zod";
import mapLoopData from "../../data/map-loop.json";
import { haversineMiles, insideRing } from "../src/lib/map";
import {
  ANCHOR_KINDS,
  REGION_ID,
  SITE_URL,
  type Anchor,
  type CsRegion,
  type OrgsFile,
} from "../src/lib/region-schema";

export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS?: AssetsBinding;
}

export interface McpOpenData {
  regions: CsRegion[];
  genomeBasin: CsRegion | null;
  anchors: Anchor[];
  orgs: OrgsFile | null;
  index: unknown;
}

const SITE_HOSTS = ["genomebasin.co", "www.genomebasin.co", "biosciencebasin.co"];
const MAX_LIMIT = 50;
const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"],
  ["Cache-Control", "no-store"],
];

const EMPTY_DATA: McpOpenData = {
  regions: [],
  genomeBasin: null,
  anchors: [],
  orgs: null,
  index: null,
};

let cachedData: Promise<McpOpenData> | null = null;

/** Reset cached data (used in unit/worker tests). */
export function resetMcpDataCache(): void {
  cachedData = null;
}

async function readAssetJson(assets: AssetsBinding, path: string): Promise<unknown> {
  const res = await assets.fetch(new Request(`https://assets.invalid/data/${path}`));
  if (!res.ok) throw new Error(`/data/${path}: HTTP ${res.status}`);
  return res.json();
}

function loadData(assets: AssetsBinding | undefined): Promise<McpOpenData> {
  if (!assets) return Promise.resolve(EMPTY_DATA);
  cachedData ??= Promise.all([
    readAssetJson(assets, "cs-regions.json"),
    readAssetJson(assets, "anchors.json"),
    readAssetJson(assets, "orgs.json"),
    readAssetJson(assets, "index.json"),
  ])
    .then(([regionsRaw, anchorsRaw, orgsRaw, index]) => {
      const regionsList = Array.isArray(regionsRaw)
        ? (regionsRaw as CsRegion[])
        : ((regionsRaw as { regions?: CsRegion[] }).regions ?? []);
      const genomeBasin = regionsList.find((r) => r.id === REGION_ID) ?? null;
      const anchors = ((anchorsRaw as { anchors?: Anchor[] }).anchors ?? []);
      const orgs = orgsRaw as OrgsFile;
      return { regions: regionsList, genomeBasin, anchors, orgs, index };
    })
    .catch((err: unknown) => {
      console.error(JSON.stringify({ msg: "mcp: open data load failed", err: String(err) }));
      cachedData = null;
      return EMPTY_DATA;
    });
  return cachedData;
}

function applyWorkerHeaders(response: Response, hostname: string): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of SECURITY_HEADERS) {
    headers.set(name, value);
  }
  if (hostname.toLowerCase().endsWith(".workers.dev")) {
    headers.set("X-Robots-Tag", "noindex");
  } else {
    headers.delete("X-Robots-Tag");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const jsonText = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

const missingError = (what: string, helperTool: string) => ({
  ...jsonText({ error: `No ${what} matched that id. Call ${helperTool} to inspect valid ids.` }),
  isError: true,
});

const tokenize = (input: string): string[] =>
  input.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]{2,}/gu) ?? [];

const INSTRUCTIONS = [
  "Genome Basin (genomebasin.co) is the Colorado Startups regional hub spanning Fitzsimons Innovation Community and CU Anschutz Medical Campus in Aurora west toward central Denver, Glendale, and Cherry Hills Village.",
  "This server is keyless, stateless, and read-only over CC0 open data.",
  "Strict honesty rule: when 0 verified startups exist in Genome Basin, report 0 and never invent startup listings.",
].join(" ");

const limitSchema = z.int().min(1).max(MAX_LIMIT).optional().describe(`Maximum items to return (1-${MAX_LIMIT}, default 10).`);
const idSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100);

/** Build a fresh stateless McpServer with 10 read-only tools over the Genome Basin data. */
export function buildServer(data: McpOpenData): McpServer {
  const server = new McpServer(
    { name: "genome-basin", title: "Genome Basin", version: "1.0.0" },
    {
      instructions: INSTRUCTIONS,
      capabilities: { tools: { listChanged: false } },
    },
  );

  // 1. get_region
  server.registerTool(
    "get_region",
    {
      title: "Get Genome Basin region",
      description: "Returns Genome Basin summary, rank badge, footprint (area, span, Silicon Valley ratio), roads, and cities from cs-regions.json.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      if (!data.genomeBasin) return missingError("region", "compare_regions");
      return jsonText({
        ...data.genomeBasin,
        rankBadge: `#${data.genomeBasin.activity.rank} of ${data.genomeBasin.activity.totalRegions}`,
        corridorLabel: "Aurora / Fitzsimons",
        legacyDomain: "biosciencebasin.co",
      });
    },
  );

  // 2. get_counts
  server.registerTool(
    "get_counts",
    {
      title: "Get 4-way counts",
      description: "Returns live startups, investors, upcoming events, and non-investor resources counts plus activity rank and score.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      if (!data.genomeBasin) return missingError("region", "get_region");
      return jsonText({
        region: data.genomeBasin.id,
        counts: data.genomeBasin.counts,
        activity: data.genomeBasin.activity,
        rankBadge: `#${data.genomeBasin.activity.rank} of ${data.genomeBasin.activity.totalRegions}`,
        honestyNotice: data.orgs?.honestyNotice ?? null,
      });
    },
  );

  // 3. list_anchors
  server.registerTool(
    "list_anchors",
    {
      title: "List verified anchors",
      description: "Lists verified Genome Basin medical campuses, biomanufacturing facilities, tech transfer offices, research institutes, and health systems.",
      inputSchema: z.object({
        kind: z.enum(ANCHOR_KINDS).optional().describe("Filter by anchor kind"),
        city: z.string().max(80).optional().describe("Filter by city (for example Aurora or Denver)"),
        limit: limitSchema,
      }),
      annotations: READ_ONLY,
    },
    async ({ kind, city, limit }) => {
      const cityLower = city?.trim().toLowerCase();
      const filtered = data.anchors.filter(
        (a) => (!kind || a.kind === kind) && (!cityLower || a.city.toLowerCase() === cityLower),
      );
      const sliced = filtered.slice(0, limit ?? 10);
      return jsonText({ total: filtered.length, anchors: sliced });
    },
  );

  // 4. get_anchor
  server.registerTool(
    "get_anchor",
    {
      title: "Get one verified anchor",
      description: "Returns one verified Genome Basin anchor by id with location, sourced fact, official URL, and read date.",
      inputSchema: z.object({
        id: idSchema.describe("Anchor slug, such as fitzsimons-innovation-community or cu-innovations"),
      }),
      annotations: READ_ONLY,
    },
    async ({ id }) => {
      const found = data.anchors.find((a) => a.id === id);
      return found ? jsonText(found) : missingError("anchor", "list_anchors");
    },
  );

  // 5. search_anchors
  server.registerTool(
    "search_anchors",
    {
      title: "Search verified anchors",
      description: "Searches verified Genome Basin anchors by keyword across name, summary, area, city, and sourced fact.",
      inputSchema: z.object({
        query: z.string().min(1).max(200).describe("Search words"),
        limit: limitSchema,
      }),
      annotations: READ_ONLY,
    },
    async ({ query, limit }) => {
      const terms = [...new Set(tokenize(query))];
      const ranked = data.anchors
        .map((anchor) => {
          const hay = tokenize(`${anchor.name} ${anchor.summary} ${anchor.area} ${anchor.city} ${anchor.fact.text}`);
          const score = terms.filter((t) => hay.some((w) => w.startsWith(t))).length;
          return { anchor, score };
        })
        .filter((row) => (terms.length === 0 ? true : row.score > 0))
        .sort((a, b) => b.score - a.score || a.anchor.id.localeCompare(b.anchor.id));
      return jsonText({
        total: ranked.length,
        anchors: ranked.slice(0, limit ?? 10).map((r) => r.anchor),
      });
    },
  );

  // 6. list_startups
  server.registerTool(
    "list_startups",
    {
      title: "List verified startups",
      description: "Returns verified startups in Genome Basin. Honors strict honesty: returns [] and nominate URLs when 0 exist.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      const startups = data.orgs?.startups ?? [];
      return jsonText({
        region: REGION_ID,
        count: data.genomeBasin?.counts.startups ?? startups.length,
        startups,
        honestyNotice:
          data.orgs?.honestyNotice ??
          "0 verified startups currently exist in Genome Basin. Never fabricate startup listings.",
        nominateUrls: data.orgs?.nominateUrls ?? {
          submit: "https://coloradostartups.org/submit/",
          leaderboard: "https://coloradostartups.org/leaderboard/",
        },
      });
    },
  );

  // 7. list_resources
  server.registerTool(
    "list_resources",
    {
      title: "List non-investor resources",
      description: "Lists the non-investor resources linked in cs-regions.json for Genome Basin.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      const resources = data.orgs?.resources ?? [];
      return jsonText({
        region: REGION_ID,
        total: resources.length,
        resourceIds: data.genomeBasin?.resources ?? resources.map((r) => r.id),
        resources,
      });
    },
  );

  // 8. check_corridor_point
  server.registerTool(
    "check_corridor_point",
    {
      title: "Check corridor point",
      description: "Checks whether a latitude/longitude coordinate sits inside the Genome Basin polygon loop and lists the nearest verified anchors.",
      inputSchema: z.object({
        lat: z.number().min(-90).max(90).describe("Latitude in decimal degrees"),
        lon: z.number().min(-180).max(180).describe("Longitude in decimal degrees"),
        limit: z.int().min(1).max(9).optional().describe("Nearest anchors to return (default 3)"),
      }),
      annotations: READ_ONLY,
    },
    async ({ lat, lon, limit }) => {
      const ring = mapLoopData.geometry.coordinates[0] as [number, number][];
      const inside = insideRing([lon, lat], ring);
      const nearest = data.anchors
        .map((a) => ({
          id: a.id,
          name: a.name,
          city: a.city,
          distanceMiles: haversineMiles(lat, lon, a.location.lat, a.location.lon),
        }))
        .sort((a, b) => a.distanceMiles - b.distanceMiles)
        .slice(0, limit ?? 3)
        .map((anchor) => ({
          ...anchor,
          distanceMiles: Number(anchor.distanceMiles.toFixed(2)),
        }));
      return jsonText({
        region: REGION_ID,
        point: { lat, lon },
        insideLoop: inside,
        note: mapLoopData.properties.note,
        nearestAnchors: nearest,
      });
    },
  );

  // 9. get_sources
  server.registerTool(
    "get_sources",
    {
      title: "Get source ledger and manifest",
      description: "Returns primary source URLs, read dates, CC0 license, and SHA-256 open data manifest.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () =>
      jsonText({
        site: SITE_URL,
        upstreamRegionsUrl: "https://coloradostartups.org/data/regions.json",
        asOf: data.genomeBasin?.activity.asOf ?? null,
        anchorSources: data.anchors.map((a) => ({
          id: a.id,
          name: a.name,
          sourceTitle: a.fact.sourceTitle,
          sourceUrl: a.fact.sourceUrl,
          read: a.fact.read,
        })),
        manifest: data.index,
      }),
  );

  // 10. compare_regions
  server.registerTool(
    "compare_regions",
    {
      title: "Compare all 6 regions",
      description: "Compares Genome Basin against all Colorado Startups regions from cs-regions.json sorted by activity rank.",
      inputSchema: z.object({}),
      annotations: READ_ONLY,
    },
    async () => {
      const sorted = [...data.regions].sort((a, b) => a.activity.rank - b.activity.rank);
      return jsonText({
        total: sorted.length,
        regions: sorted.map((r) => ({
          id: r.id,
          name: r.name,
          rank: r.activity.rank,
          score: r.activity.score,
          counts: r.counts,
          areaSqMi: r.geography.areaSqMi,
          vsSiliconValley: r.geography.vsSiliconValley,
          siteUrl: r.siteUrl,
        })),
      });
    },
  );

  return server;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/mcp") {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response(null, { status: 404 });
    }

    const host = url.hostname.toLowerCase();
    const isWorkersDev = host.endsWith(".workers.dev");
    const allowedHosts = [...SITE_HOSTS, ...localhostAllowedHostnames()];
    if (!allowedHosts.includes(host) && !isWorkersDev) {
      return applyWorkerHeaders(
        Response.json(
          { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Host not allowed" } },
          { status: 403 },
        ),
        host,
      );
    }

    const rejected = originValidationResponse(request, [...SITE_HOSTS, host]);
    if (rejected) {
      return applyWorkerHeaders(rejected, host);
    }

    if (request.method === "GET") {
      const accept = request.headers.get("Accept") ?? "";
      if (accept.includes("text/html")) {
        return applyWorkerHeaders(
          new Response(null, { status: 303, headers: { Location: "/ai/" } }),
          host,
        );
      }
      return applyWorkerHeaders(
        Response.json(
          { jsonrpc: "2.0", id: null, error: { code: -32000, message: "Method not allowed. Use POST for MCP JSON-RPC." } },
          { status: 405, headers: { Allow: "POST" } },
        ),
        host,
      );
    }

    if (request.method === "OPTIONS") {
      return applyWorkerHeaders(
        new Response(null, {
          status: 204,
          headers: { Allow: "POST, GET, OPTIONS" },
        }),
        host,
      );
    }

    if (request.method !== "POST") {
      return applyWorkerHeaders(
        Response.json(
          { jsonrpc: "2.0", id: null, error: { code: -32000, message: "Method not allowed." } },
          { status: 405, headers: { Allow: "POST" } },
        ),
        host,
      );
    }

    try {
      const data = await loadData(env.ASSETS);
      const response = await createMcpHandler(() => buildServer(data), {
        legacy: "stateless",
        responseMode: "auto",
        maxRequestBodySize: 64 * 1024,
        onerror: (err) => console.error(JSON.stringify({ msg: "mcp error", err: err.message })),
      }).fetch(request);
      return applyWorkerHeaders(response, host);
    } catch (err) {
      console.error(JSON.stringify({ msg: "mcp failed", err: String(err) }));
      return applyWorkerHeaders(
        Response.json(
          { jsonrpc: "2.0", id: null, error: { code: -32603, message: "unavailable" } },
          { status: 503 },
        ),
        host,
      );
    }
  },
};

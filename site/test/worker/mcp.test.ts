import { beforeEach, describe, expect, it } from "vitest";
import { buildDataBundle } from "../../src/lib/data";
import { MCP_TOOLS } from "../../src/lib/ai";
import worker, { resetMcpDataCache, type Env } from "../../worker/mcp";

function createMockEnv(): Env {
  const bundle = buildDataBundle();
  const map: Record<string, string> = {
    "/data/cs-regions.json": bundle.csRegionsJson,
    "/data/anchors.json": bundle.anchorsJson,
    "/data/orgs.json": bundle.orgsJson,
    "/data/index.json": bundle.indexJson,
  };
  return {
    ASSETS: {
      async fetch(request: Request): Promise<Response> {
        const pathname = new URL(request.url).pathname;
        const body = map[pathname];
        if (!body) return new Response("Not found", { status: 404 });
        return new Response(body, { status: 200, headers: { "Content-Type": "application/json" } });
      },
    },
  };
}

const VERSION = "2026-07-28";
const META = {
  "io.modelcontextprotocol/protocolVersion": VERSION,
  "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
  "io.modelcontextprotocol/clientCapabilities": {},
};

async function postMcp(
  body: { jsonrpc: "2.0"; id: unknown; method: string; params?: Record<string, unknown> },
  url = "https://genomebasin.co/mcp",
  headers: Record<string, string> = {},
): Promise<Response> {
  const isInit = body.method === "initialize";
  const payload = isInit ? body : { ...body, params: { ...(body.params ?? {}), _meta: META } };
  const modernHeaders: Record<string, string> = isInit
    ? {}
    : {
        "MCP-Protocol-Version": VERSION,
        "Mcp-Method": body.method,
        ...(typeof body.params?.name === "string" ? { "Mcp-Name": body.params.name } : {}),
      };
  return worker.fetch(
    new Request(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...modernHeaders,
        ...headers,
      },
      body: JSON.stringify(payload),
    }),
    createMockEnv(),
  );
}

async function readRpcJson(res: Response): Promise<Record<string, unknown>> {
  const contentType = res.headers.get("content-type") ?? "";
  const raw = await res.text();
  if (contentType.includes("text/event-stream") || raw.startsWith("event:")) {
    const dataLine = raw
      .split("\n")
      .find((line) => line.startsWith("data: "));
    if (!dataLine) throw new Error(`Missing SSE data line in response: ${raw}`);
    return JSON.parse(dataLine.slice("data: ".length)) as Record<string, unknown>;
  }
  return JSON.parse(raw) as Record<string, unknown>;
}

describe("Stateless Streamable HTTP /mcp Worker", () => {
  beforeEach(() => {
    resetMcpDataCache();
  });

  it("handles initialize and lists all 10 read-only tools", async () => {
    const initRes = await postMcp({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "vitest", version: "1.0.0" },
      },
    });
    expect(initRes.status).toBe(200);
    const initJson = (await readRpcJson(initRes)) as { result: { serverInfo: { name: string } } };
    expect(initJson.result.serverInfo.name).toBe("genome-basin");

    const listRes = await postMcp({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    expect(listRes.status).toBe(200);
    const listJson = (await readRpcJson(listRes)) as {
      result: { tools: Array<{ name: string; annotations?: { readOnlyHint?: boolean } }> };
    };
    const names = listJson.result.tools.map((t) => t.name);
    expect(names).toHaveLength(10);
    expect(names).toEqual(MCP_TOOLS.map((t) => t.name));
    for (const tool of listJson.result.tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
    }
  });

  it("executes all 10 read-only tools accurately and honors 0 startups honesty", async () => {
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const res = await postMcp({
        jsonrpc: "2.0",
        id: name,
        method: "tools/call",
        params: { name, arguments: args },
      });
      expect(res.status).toBe(200);
      const json = (await readRpcJson(res)) as {
        result: { isError?: boolean; content: Array<{ text: string }> };
      };
      return {
        isError: Boolean(json.result.isError),
        payload: JSON.parse(json.result.content[0]!.text) as Record<string, unknown>,
      };
    };

    const region = await call("get_region");
    expect(region.payload.rankBadge).toBe("#6 of 6");
    expect(region.payload.legacyDomain).toBe("biosciencebasin.co");
    expect((region.payload.geography as { areaSqMi: number; vsSiliconValley: number; roads: string[] }).areaSqMi).toBe(89);
    expect((region.payload.geography as { areaSqMi: number; vsSiliconValley: number; roads: string[] }).vsSiliconValley).toBe(0.94);
    expect((region.payload.geography as { areaSqMi: number; vsSiliconValley: number; roads: string[] }).roads).toHaveLength(9);

    const counts = await call("get_counts");
    expect(counts.payload.counts).toEqual({ startups: 0, investors: 0, events: 0, resources: 3 });

    const anchors = await call("list_anchors", { city: "Aurora" });
    expect(anchors.payload.total).toBe(6);

    const anchor = await call("get_anchor", { id: "fitzsimons-innovation-community" });
    expect(anchor.isError).toBe(false);
    expect(anchor.payload.name).toBe("Fitzsimons Innovation Community");

    const missing = await call("get_anchor", { id: "nonexistent-anchor" });
    expect(missing.isError).toBe(true);

    const search = await call("search_anchors", { query: "biomanufacturing" });
    expect(search.payload.total).toBeGreaterThanOrEqual(1);

    const startups = await call("list_startups");
    expect(startups.payload.count).toBe(0);
    expect(startups.payload.startups).toEqual([]);
    expect(String(startups.payload.honestyNotice)).toContain("0 verified startups");

    const resources = await call("list_resources");
    expect(resources.payload.total).toBe(3);

    const point = await call("check_corridor_point", { lat: 39.745191, lon: -104.837587 });
    expect(point.payload.insideLoop).toBe(true);
    expect((point.payload.nearestAnchors as unknown[]).length).toBe(3);

    const tieBreaker = await call("check_corridor_point", { lat: 39.746322, lon: -104.839504, limit: 1 });
    expect((tieBreaker.payload.nearestAnchors as Array<{ id: string }>)[0]?.id).toBe(
      "fitzsimons-innovation-community",
    );

    const sources = await call("get_sources");
    expect((sources.payload.anchorSources as unknown[]).length).toBe(9);

    const compare = await call("compare_regions");
    expect(compare.payload.total).toBe(6);
  });

  it("enforces HTTP semantics: GET HTML -> 303, GET non-HTML -> 405 Allow: POST, bad Origin -> 403", async () => {
    const htmlGet = await worker.fetch(
      new Request("https://genomebasin.co/mcp", {
        method: "GET",
        headers: { Accept: "text/html,application/xhtml+xml" },
      }),
      createMockEnv(),
    );
    expect(htmlGet.status).toBe(303);
    expect(htmlGet.headers.get("Location")).toBe("/ai/");

    const jsonGet = await worker.fetch(
      new Request("https://genomebasin.co/mcp", {
        method: "GET",
        headers: { Accept: "application/json" },
      }),
      createMockEnv(),
    );
    expect(jsonGet.status).toBe(405);
    expect(jsonGet.headers.get("Allow")).toBe("POST");

    const badOrigin = await postMcp(
      { jsonrpc: "2.0", id: 99, method: "tools/list", params: {} },
      "https://genomebasin.co/mcp",
      { Origin: "https://evil.example" },
    );
    expect(badOrigin.status).toBe(403);
  });

  it("applies programmatic security headers and sets X-Robots-Tag: noindex ONLY on *.workers.dev", async () => {
    const prodRes = await postMcp(
      { jsonrpc: "2.0", id: 10, method: "tools/list", params: {} },
      "https://genomebasin.co/mcp",
    );
    expect(prodRes.headers.get("Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains");
    expect(prodRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(prodRes.headers.get("X-Frame-Options")).toBe("DENY");
    expect(prodRes.headers.get("X-Robots-Tag")).toBeNull();

    const previewRes = await postMcp(
      { jsonrpc: "2.0", id: 11, method: "tools/list", params: {} },
      "https://genome-basin-site.coloradostartups.workers.dev/mcp",
    );
    expect(previewRes.headers.get("X-Robots-Tag")).toBe("noindex");
  });
});

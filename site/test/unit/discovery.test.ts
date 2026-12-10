import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ROBOTS_TXT } from "../../src/pages/robots.txt";
import { DATA_DIR, getRegionModel } from "../../src/lib/region";
import { buildLlmsTxt, buildTwins } from "../../src/lib/twins";

const REPO_ROOT = resolve(DATA_DIR, "..");
const SITE_ROOT = resolve(REPO_ROOT, "site");

function walkFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".astro" || entry.name === "dist" || entry.name === "coverage") {
      continue;
    }
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.has(entry.name.slice(entry.name.lastIndexOf(".")))) {
      out.push(full);
    }
  }
  return out;
}

describe("Discovery files, wrangler.jsonc, headers, and zero dashes", () => {
  it("ships valid wrangler.jsonc matching Genome Basin Worker settings", () => {
    const wrangler = JSON.parse(readFileSync(resolve(SITE_ROOT, "wrangler.jsonc"), "utf8"));
    expect(wrangler.name).toBe("genome-basin-site");
    expect(wrangler.account_id).toBe("437b80fdd39fee1c4daab6da32fa5aeb");
    expect(wrangler.compatibility_date).toBe("2026-12-09");
    expect(wrangler.compatibility_flags).toEqual(["nodejs_compat"]);
    expect(wrangler.routes).toEqual([{ pattern: "genomebasin.co", custom_domain: true }]);
    expect(wrangler.workers_dev).toBe(true);
    expect(wrangler.observability).toEqual({ enabled: true, traces: { enabled: true } });
    expect(wrangler.assets).toEqual({
      directory: "./dist",
      binding: "ASSETS",
      run_worker_first: ["/mcp"],
      html_handling: "auto-trailing-slash",
      not_found_handling: "404-page",
    });
  });

  it("ships all 3 .well-known discovery files", () => {
    const apiCatalog = JSON.parse(readFileSync(resolve(SITE_ROOT, "public/.well-known/api-catalog"), "utf8"));
    expect(apiCatalog.linkset[0].anchor).toBe("https://genomebasin.co/.well-known/api-catalog");
    expect(apiCatalog.linkset[0].item.some((i: { href: string }) => i.href === "https://genomebasin.co/mcp")).toBe(true);

    const serverCard = JSON.parse(
      readFileSync(resolve(SITE_ROOT, "public/.well-known/mcp/server-card.json"), "utf8"),
    );
    expect(serverCard.$schema).toBe("https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json");
    expect(serverCard.name).toBe("io.github.Colorado-Startups/genome-basin");
    expect(serverCard.remotes).toEqual([{ type: "streamable-http", url: "https://genomebasin.co/mcp" }]);

    const aiCatalog = JSON.parse(readFileSync(resolve(SITE_ROOT, "public/.well-known/ai-catalog.json"), "utf8"));
    expect(aiCatalog.specVersion).toBe("0.9");
    expect(aiCatalog.entries[0].url).toBe("https://genomebasin.co/.well-known/mcp/server-card.json");
  });

  it("keeps X-Robots-Tag: noindex scoped only to workers.dev in _headers", () => {
    const headers = readFileSync(resolve(SITE_ROOT, "public/_headers"), "utf8");
    const lines = headers.split("\n");
    const noindexIndexes = lines
      .map((line, i) => (line.includes("X-Robots-Tag: noindex") ? i : -1))
      .filter((i) => i >= 0);
    expect(noindexIndexes).toHaveLength(1);
    expect(lines[noindexIndexes[0]! - 1]).toContain("workers.dev");
  });

  it("generates llms.txt, robots.txt, and Markdown twins", () => {
    const llms = buildLlmsTxt();
    expect(llms).toContain("# Genome Basin");
    expect(llms).toContain("https://genomebasin.co/mcp");
    expect(llms).toContain("https://genomebasin.co/data/cs-regions.json");
    expect(ROBOTS_TXT).toContain("Sitemap: https://genomebasin.co/sitemap-index.xml");

    const twins = buildTwins();
    expect(twins.has("/index.md")).toBe(true);
    expect(twins.get("/index.md")).toContain("0 verified startups");
    expect(twins.get("/ai/index.md")).toContain("agy mcp add --type http genome-basin https://genomebasin.co/mcp");
    expect(twins.get("/ai/index.md")).toContain("~/.config/devin/mcp_config.json");

    const base = getRegionModel();
    const populatedTwins = buildTwins({
      ...base,
      region: { ...base.region, counts: { ...base.region.counts, startups: 1 } },
      orgsData: {
        ...base.orgsData,
        startups: [
          {
            id: "demo-bio",
            name: "Demo Bio",
            url: "https://example.org/demo-bio",
            city: "Aurora",
            summary: "Cell therapy developer.",
          },
        ],
      },
    });
    for (const twinKey of ["/index.md", "/directory/index.md"]) {
      const md = populatedTwins.get(twinKey) ?? "";
      expect(md, `${twinKey} should list verified startups`).toContain("[Demo Bio](https://example.org/demo-bio) (Aurora): Cell therapy developer.");
      expect(md, `${twinKey} should omit empty-state notice when startups exist`).not.toContain(base.orgsData.honestyNotice);
    }
  });

  it("keeps worker/mcp.ts and its local import graph free of node:fs and region.ts", () => {
    const workerSrc = readFileSync(resolve(SITE_ROOT, "worker/mcp.ts"), "utf8");
    const schemaSrc = readFileSync(resolve(SITE_ROOT, "src/lib/region-schema.ts"), "utf8");
    const mapSrc = readFileSync(resolve(SITE_ROOT, "src/lib/map.ts"), "utf8");

    expect(workerSrc).not.toMatch(/from\s+["'][^"']*\/region["']/);
    expect(workerSrc).not.toMatch(/from\s+["'][^"']*\/data["']/);
    for (const [name, src] of [
      ["worker/mcp.ts", workerSrc],
      ["src/lib/region-schema.ts", schemaSrc],
      ["src/lib/map.ts", mapSrc],
    ] as const) {
      expect(src, `${name} must not import node:*`).not.toMatch(/["']node:/);
    }
  });

  it("contains zero em dashes or en dashes across data, site source, and workflows", () => {
    const files = [
      ...walkFiles(DATA_DIR, new Set([".json"])),
      ...walkFiles(resolve(SITE_ROOT, "src"), new Set([".ts", ".astro", ".css"])),
      ...walkFiles(resolve(SITE_ROOT, "public"), new Set([".js", ".json"])),
      ...walkFiles(resolve(REPO_ROOT, ".github"), new Set([".yml", ".yaml", ".md"])),
    ];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content, `${file} contains em dash`).not.toContain("\u2014");
      expect(content, `${file} contains en dash`).not.toContain("\u2013");
    }
  });
});

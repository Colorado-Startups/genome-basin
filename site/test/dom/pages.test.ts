// @vitest-environment jsdom
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { DATA_DIR } from "../../src/lib/region";

const DIST_DIR = resolve(DATA_DIR, "../site/dist");

const BUILT_ROUTES = [
  "index.html",
  "map/index.html",
  "directory/index.html",
  "sources/index.html",
  "about/index.html",
  "ai/index.html",
  "404.html",
];

function parseHtml(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

describe("Built static HTML routes, honesty rules, 7-app /ai/, and axe a11y", () => {
  it("renders all required routes and files in site/dist/", () => {
    for (const rel of [
      ...BUILT_ROUTES,
      "llms.txt",
      "index.md",
      "robots.txt",
      "sitemap-index.xml",
      "data/cs-regions.json",
      "data/anchors.json",
      "data/orgs.json",
      "data/index.json",
      ".well-known/api-catalog",
      ".well-known/mcp/server-card.json",
      ".well-known/ai-catalog.json",
    ]) {
      expect(existsSync(resolve(DIST_DIR, rel)), `Missing dist file: ${rel}`).toBe(true);
    }
  });

  it("renders dynamic counts, #6 of 6 badge, honest 0 startups empty-state, and 9 anchors on /", () => {
    const html = readFileSync(resolve(DIST_DIR, "index.html"), "utf8");
    const doc = parseHtml(html);

    expect(doc.querySelector("[data-rank-badge]")?.textContent?.trim()).toBe("#6 of 6");
    expect(doc.querySelector("[data-footprint]")?.textContent).toContain("89 sq mi");
    expect(doc.querySelector("[data-footprint]")?.textContent).toContain("0.94x Silicon Valley");
    expect(html).toContain("Aurora, Glendale, Cherry Hills Village");
    expect(doc.querySelector('[data-count="startups"]')?.textContent?.trim()).toBe("0");
    expect(doc.querySelector('[data-count="investors"]')?.textContent?.trim()).toBe("0");
    expect(doc.querySelector('[data-count="events"]')?.textContent?.trim()).toBe("0");
    expect(doc.querySelector('[data-count="resources"]')?.textContent?.trim()).toBe("3");

    const empty = doc.querySelector("[data-startups-empty]");
    expect(empty).not.toBeNull();
    expect(empty?.textContent).toContain("0 verified startups");
    expect(html).toContain("https://coloradostartups.org/submit/");
    expect(html).toContain("https://coloradostartups.org/leaderboard/");
  });

  it("renders the 7-app /ai/ page with Antigravity serverUrl and agy mcp add, plus 10 MCP tools", () => {
    const html = readFileSync(resolve(DIST_DIR, "ai/index.html"), "utf8");
    const doc = parseHtml(html);

    const clients = doc.querySelectorAll("[data-client]");
    expect(clients).toHaveLength(7);

    const tools = doc.querySelectorAll("[data-mcp-tool]");
    expect(tools).toHaveLength(10);

    const antigravity = doc.querySelector('[data-client="antigravity"]')?.textContent ?? "";
    expect(antigravity).toContain("agy mcp add --type http genome-basin https://genomebasin.co/mcp");
    expect(antigravity).toContain("~/.gemini/config/mcp_config.json");
    expect(antigravity).toContain('"serverUrl": "https://genomebasin.co/mcp"');

    const devin = doc.querySelector('[data-client="devin"]')?.textContent ?? "";
    expect(devin).toContain("~/.config/devin/mcp_config.json");
  });

  it("ships zero executable inline scripts across all HTML routes (CSP script-src 'self')", () => {
    for (const rel of BUILT_ROUTES) {
      const html = readFileSync(resolve(DIST_DIR, rel), "utf8");
      const doc = parseHtml(html);
      const inlineScripts = [...doc.querySelectorAll("script")].filter(
        (s) => !s.getAttribute("src") && s.getAttribute("type") !== "application/ld+json",
      );
      expect(inlineScripts, `Inline script found in ${rel}`).toHaveLength(0);
    }
  });

  it("passes axe-core semantic and WCAG structural checks on every route", async () => {
    for (const rel of BUILT_ROUTES) {
      const html = readFileSync(resolve(DIST_DIR, rel), "utf8");
      const parsed = parseHtml(html);
      document.documentElement.lang = parsed.documentElement.lang || "en";
      document.head.innerHTML = parsed.head.innerHTML;
      document.body.innerHTML = parsed.body.innerHTML;
      const results = await axe.run(document.documentElement, {
        rules: {
          // jsdom does not compute stylesheet visual layouts or canvas pixel contrast.
          "color-contrast": { enabled: false },
        },
      });
      expect(results.violations, `axe violations in ${rel}: ${JSON.stringify(results.violations)}`).toEqual([]);
    }
  });
});

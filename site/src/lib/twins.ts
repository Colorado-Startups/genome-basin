import { AI_CLIENTS, MCP_ENDPOINT, MCP_TOOLS } from "./ai";
import { ANCHOR_KIND_LABELS, CORRIDOR_LABEL, LEGACY_DOMAIN, SITE_URL, getRegionModel, type GenomeBasinModel, type OrgsFile } from "./region";

export const NAV_PAGES = [
  { href: "/", label: "Home" },
  { href: "/map/", label: "Map" },
  { href: "/directory/", label: "Directory" },
  { href: "/sources/", label: "Sources" },
  { href: "/about/", label: "About" },
  { href: "/ai/", label: "Use with AI" },
] as const;

export function twinPath(href: string): string {
  return href === "/" ? "/index.md" : `${href}index.md`;
}

export function buildLlmsTxt(): string {
  const model = getRegionModel();
  const r = model.region;
  return [
    `# ${r.name}`,
    "",
    `> ${r.summary} Rank ${model.rankBadge} (${r.activity.score} pts). Footprint: ${model.footprintLine}.`,
    "",
    "## Pages",
    "",
    ...NAV_PAGES.map((p) => `- [${p.label}](${SITE_URL}${twinPath(p.href)}): Markdown twin of ${SITE_URL}${p.href}`),
    "",
    "## Open data",
    "",
    `- [cs-regions.json](${SITE_URL}/data/cs-regions.json): Colorado Startups regions dataset synced from coloradostartups.org`,
    `- [anchors.json](${SITE_URL}/data/anchors.json): ${model.anchorsData.anchors.length} verified Genome Basin anchors`,
    `- [orgs.json](${SITE_URL}/data/orgs.json): Genome Basin startups (${r.counts.startups} verified) and non-investor resources (${r.counts.resources})`,
    `- [index.json](${SITE_URL}/data/index.json): SHA-256 manifest of open data files`,
    "",
    "## Tools and discovery",
    "",
    `- [MCP server](${MCP_ENDPOINT}): Stateless Streamable HTTP MCP endpoint (${MCP_TOOLS.length} read-only tools)`,
    `- [SEP-2127 Server Card](${SITE_URL}/.well-known/mcp/server-card.json): MCP server discovery metadata`,
    `- [AI Catalog](${SITE_URL}/.well-known/ai-catalog.json): AI catalog index`,
    `- [API Catalog](${SITE_URL}/.well-known/api-catalog): RFC 9727 linkset`,
    "",
    "## Optional",
    "",
    `- [Source repository](${r.repoUrl}): GitHub repository for Genome Basin`,
    `- [Colorado Startups region page](https://coloradostartups.org${r.url}): Upstream regional hub`,
    `- [CC0 1.0 license](https://creativecommons.org/publicdomain/zero/1.0/): Public domain dedication for original site content`,
    "",
  ].join("\n");
}

function startupSection(orgs: OrgsFile, heading: string): string[] {
  const rows =
    orgs.startups.length > 0
      ? orgs.startups.map(
          (s) => `- [${s.name}](${s.url})${s.city ? ` (${s.city})` : ""}${s.summary ? `: ${s.summary}` : ""}`,
        )
      : [orgs.honestyNotice];
  return [
    heading,
    "",
    ...rows,
    "",
    `- Submit a startup: ${orgs.nominateUrls.submit}`,
    `- Nominate on Leaderboard: ${orgs.nominateUrls.leaderboard}`,
    "",
  ];
}

export function buildTwins(model: GenomeBasinModel = getRegionModel()): Map<string, string> {
  const r = model.region;
  const anchors = model.anchorsData.anchors;
  const orgs = model.orgsData;

  const footer = [
    "## Open data",
    "",
    `- [cs-regions.json](${SITE_URL}/data/cs-regions.json)`,
    `- [anchors.json](${SITE_URL}/data/anchors.json)`,
    `- [orgs.json](${SITE_URL}/data/orgs.json)`,
    `- [index.json](${SITE_URL}/data/index.json)`,
    `- [llms.txt](${SITE_URL}/llms.txt)`,
    "",
    "License: CC0 1.0 for original Genome Basin content.",
    "",
  ];

  const home = [
    `# ${r.name}`,
    "",
    `> ${r.summary}`,
    "",
    `- Corridor: ${CORRIDOR_LABEL}`,
    `- Activity rank: ${model.rankBadge} (${r.activity.score} pts, as of ${r.activity.asOf})`,
    `- Footprint: ${model.footprintLine} (${r.geography.spanMi} mi span)`,
    `- Core cities: ${r.cities.join(", ")}`,
    `- Nearby cities: ${r.nearby.join(", ")}`,
    `- 4-way counts: ${r.counts.startups} Startups, ${r.counts.investors} Investors, ${r.counts.events} Events, ${r.counts.resources} Non-Investor Resources`,
    `- Legacy domain: ${LEGACY_DOMAIN} redirects (HTTP 301) to ${SITE_URL}`,
    "",
    ...startupSection(orgs, orgs.startups.length > 0 ? "## Verified startups" : "## Startups status (honesty policy)"),
    "## Verified anchors",
    "",
    ...anchors.map((a) => `- [${a.name}](${a.url}) (${ANCHOR_KIND_LABELS[a.kind]}, ${a.city}): ${a.summary}`),
    "",
    ...footer,
  ];

  const map = [
    "# Genome Basin Map",
    "",
    `> Footprint: ${model.footprintLine}, ${r.geography.spanMi} mi span across ${r.cities.join(", ")} and nearby ${r.nearby.join(", ")}.`,
    "",
    `Corridor roads: ${r.geography.roads.join(", ")}.`,
    "",
    "## Anchor coordinates",
    "",
    ...anchors.map((a) => `- ${a.name} (${a.city}): ${a.location.lat}, ${a.location.lon} (${a.url})`),
    "",
    ...footer,
  ];

  const directory = [
    "# Genome Basin Directory",
    "",
    `> ${r.counts.startups} verified startups, ${r.counts.investors} investors, ${r.counts.events} upcoming events, ${r.counts.resources} non-investor resources, and ${anchors.length} verified institutional anchors.`,
    "",
    ...startupSection(orgs, "## Startups"),
    "## Non-investor resources (Colorado Startups)",
    "",
    ...orgs.resources.map((res) => `- [${res.name}](${res.url}) (${res.city}, ${res.type}): ${res.description}`),
    "",
    `## All ${anchors.length} verified anchors`,
    "",
    ...anchors.map((a) => `- [${a.name}](${a.url}) (${ANCHOR_KIND_LABELS[a.kind]}, ${a.city}): ${a.fact.text} (Read ${a.fact.read})`),
    "",
    ...footer,
  ];

  const sources = [
    "# Sources and Verification",
    "",
    "> Every figure, region boundary, and anchor fact is traced to a public primary source with a recorded read date.",
    "",
    `- Upstream regions feed: https://coloradostartups.org/data/regions.json (synced to data/cs-regions.json, asOf ${r.activity.asOf})`,
    `- Activity formula: ${r.activity.formula}`,
    `- Polygon method: ${model.mapLoop.properties.method}`,
    "",
    "## Anchor sources",
    "",
    ...anchors.map((a) => `- ${a.name}: [${a.fact.sourceTitle}](${a.fact.sourceUrl}) (read ${a.fact.read})`),
    "",
    ...footer,
  ];

  const about = [
    "# About Genome Basin",
    "",
    `> ${r.summary}`,
    "",
    `- Primary domain: ${SITE_URL}`,
    `- Legacy redirect: ${LEGACY_DOMAIN} (HTTP/2 301 to ${SITE_URL})`,
    `- Repository: ${r.repoUrl}`,
    `- Project board: ${r.boardUrl}`,
    "- Privacy: No cookies and no tracking scripts.",
    "",
    ...footer,
  ];

  const ai = [
    "# Use Genome Basin with AI",
    "",
    `> Stateless Streamable HTTP MCP server at ${MCP_ENDPOINT} with ${MCP_TOOLS.length} read-only tools. Free, keyless, CC0.`,
    "",
    "## Supported clients",
    "",
    ...AI_CLIENTS.map(
      (c) =>
        `- **${c.name}**: ${c.command ?? c.steps?.join(" ")}${c.configPath ? ` (config: \`${c.configPath}\`)` : ""}`,
    ),
    "",
    "## 10 read-only MCP tools",
    "",
    ...MCP_TOOLS.map((t) => `- \`${t.name}\`: ${t.description}`),
    "",
    ...footer,
  ];

  const entries: [string, string[]][] = [
    ["/index.md", home],
    ["/map/index.md", map],
    ["/directory/index.md", directory],
    ["/sources/index.md", sources],
    ["/about/index.md", about],
    ["/ai/index.md", ai],
  ];

  return new Map(entries.map(([p, lines]) => [p, lines.join("\n")]));
}

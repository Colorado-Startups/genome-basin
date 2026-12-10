export const MCP_ENDPOINT = "https://genomebasin.co/mcp";
export const SERVER_SLUG = "genome-basin";

export interface McpToolDoc {
  name: string;
  title: string;
  description: string;
}

export const MCP_TOOLS: readonly McpToolDoc[] = [
  { name: "get_region", title: "Get Genome Basin region", description: "Region summary, rank badge, footprint, roads, and core cities from cs-regions.json." },
  { name: "get_counts", title: "Get 4-way counts", description: "Live startups, investors, upcoming events, and non-investor resources counts plus activity score." },
  { name: "list_anchors", title: "List verified anchors", description: "Filter verified Genome Basin medical, research, biomanufacturing, and health-system anchors by kind or city." },
  { name: "get_anchor", title: "Get one anchor", description: "Full record for one verified anchor by id, including location and sourced fact with read date." },
  { name: "search_anchors", title: "Search anchors", description: "Keyword search across verified anchor names, summaries, areas, and sourced facts." },
  { name: "list_startups", title: "List verified startups", description: "Returns verified startups in Genome Basin (currently empty state: 0 verified) and nominate CTAs." },
  { name: "list_resources", title: "List region resources", description: "Non-investor resources linked in cs-regions.json with matched anchor metadata." },
  { name: "check_corridor_point", title: "Check corridor point", description: "Check if a lat/lon coordinate falls inside the Genome Basin loop and find the nearest anchors." },
  { name: "get_sources", title: "Get data sources", description: "Source ledger, read dates, CC0 license, and SHA-256 data manifest." },
  { name: "compare_regions", title: "Compare all 6 regions", description: "Compare Genome Basin with all Colorado Startups regions by rank, counts, and area." },
];

export interface AiClientCard {
  id: string;
  name: string;
  effort: string;
  command?: string;
  configPath?: string;
  configJson?: string;
  steps?: readonly string[];
  note: string;
  docsUrl: string;
}

export const AI_CLIENTS: readonly AiClientCard[] = [
  {
    id: "antigravity",
    name: "Antigravity",
    effort: "One command or config",
    command: `agy mcp add --type http ${SERVER_SLUG} ${MCP_ENDPOINT}`,
    configPath: "~/.gemini/config/mcp_config.json",
    configJson: JSON.stringify(
      {
        mcpServers: {
          [SERVER_SLUG]: {
            serverUrl: MCP_ENDPOINT,
          },
        },
      },
      null,
      2,
    ),
    note: "Antigravity reads ~/.gemini/config/mcp_config.json using the serverUrl field.",
    docsUrl: "https://genomebasin.co/ai/",
  },
  {
    id: "claude",
    name: "Claude (Web and Desktop)",
    effort: "A few steps",
    steps: [
      "Open Customize > Connectors > + Add > Add custom connector.",
      "Name it Genome Basin and paste https://genomebasin.co/mcp.",
      "Leave authentication set to None / No sign in, then click Add.",
    ],
    note: "Works in claude.ai and syncs into Claude Desktop.",
    docsUrl: "https://support.claude.com",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    effort: "One command",
    command: `claude mcp add --transport http ${SERVER_SLUG} ${MCP_ENDPOINT}`,
    note: "Keyless Streamable HTTP transport.",
    docsUrl: "https://code.claude.com/docs",
  },
  {
    id: "opencode",
    name: "OpenCode",
    effort: "One command or config",
    command: `opencode mcp add ${SERVER_SLUG} --url ${MCP_ENDPOINT}`,
    configPath: "opencode.json",
    configJson: JSON.stringify(
      {
        $schema: "https://opencode.ai/config.json",
        mcp: {
          [SERVER_SLUG]: {
            type: "remote",
            url: MCP_ENDPOINT,
            oauth: false,
          },
        },
      },
      null,
      2,
    ),
    note: "Works with local or remote models in OpenCode.",
    docsUrl: "https://opencode.ai/docs/mcp-servers",
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    effort: "One command or config",
    command: `gemini mcp add -t http ${SERVER_SLUG} ${MCP_ENDPOINT}`,
    configPath: "~/.gemini/settings.json",
    configJson: JSON.stringify(
      {
        mcpServers: {
          [SERVER_SLUG]: {
            httpUrl: MCP_ENDPOINT,
          },
        },
      },
      null,
      2,
    ),
    note: "Gemini CLI uses httpUrl in ~/.gemini/settings.json.",
    docsUrl: "https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/mcp-server.md",
  },
  {
    id: "devin",
    name: "Devin Desktop",
    effort: "One command or config",
    command: `devin mcp add -s user ${SERVER_SLUG} ${MCP_ENDPOINT}`,
    configPath: "~/.config/devin/mcp_config.json",
    configJson: JSON.stringify(
      {
        mcpServers: {
          [SERVER_SLUG]: {
            url: MCP_ENDPOINT,
            transport: "http",
          },
        },
      },
      null,
      2,
    ),
    note: "Works in Devin Desktop and Devin CLI.",
    docsUrl: "https://docs.devin.ai",
  },
  {
    id: "zed",
    name: "Zed Desktop",
    effort: "A few steps",
    steps: [
      "Open Settings > AI > MCP Servers.",
      "Click Add Server > Add Remote Server.",
      "Name it Genome Basin and paste https://genomebasin.co/mcp.",
    ],
    configPath: "settings.json",
    configJson: JSON.stringify(
      {
        context_servers: {
          [SERVER_SLUG]: {
            url: MCP_ENDPOINT,
          },
        },
      },
      null,
      2,
    ),
    note: "Zed stores remote servers under context_servers in settings.json.",
    docsUrl: "https://zed.dev/docs/ai/mcp",
  },
];

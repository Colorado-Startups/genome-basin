import { z } from "zod";

export const SITE_URL = "https://genomebasin.co";
export const LEGACY_DOMAIN = "biosciencebasin.co";
export const REGION_ID = "genome-basin";
export const CORRIDOR_LABEL = "Aurora / Fitzsimons";
export const CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/";

export const ANCHOR_KINDS = [
  "campus",
  "incubator",
  "manufacturing",
  "tech_transfer",
  "health_system",
  "research_institute",
] as const;

export type AnchorKind = (typeof ANCHOR_KINDS)[number];

export const ANCHOR_KIND_LABELS: Record<AnchorKind, string> = {
  campus: "Medical Campus",
  incubator: "Innovation Campus",
  manufacturing: "Biomanufacturing",
  tech_transfer: "Tech Transfer",
  health_system: "Health System",
  research_institute: "Research Institute",
};

export const CsRegionSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string(),
  url: z.string(),
  cities: z.array(z.string()),
  nearby: z.array(z.string()),
  resources: z.array(z.string()),
  siteUrl: z.url(),
  repoUrl: z.url(),
  boardUrl: z.url(),
  mcpUrl: z.url(),
  counts: z.object({
    startups: z.number().int().min(0),
    investors: z.number().int().min(0),
    events: z.number().int().min(0),
    resources: z.number().int().min(0),
  }),
  activity: z.object({
    score: z.number().int().min(0),
    rank: z.number().int().min(1),
    totalRegions: z.number().int().min(1),
    formula: z.string(),
    asOf: z.string(),
  }),
  geography: z.object({
    areaSqMi: z.number().positive(),
    spanMi: z.number().positive(),
    vsSiliconValley: z.number().positive(),
    roads: z.array(z.string()),
  }),
});

export type CsRegion = z.infer<typeof CsRegionSchema>;

export const AnchorSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  kind: z.enum(ANCHOR_KINDS),
  city: z.string().min(1),
  area: z.string().min(1),
  url: z.url(),
  csResourceId: z.string().optional(),
  summary: z.string().min(1),
  fact: z.object({
    text: z.string().min(1),
    sourceUrl: z.url(),
    sourceTitle: z.string().min(1),
    read: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    precision: z.string(),
  }),
});

export type Anchor = z.infer<typeof AnchorSchema>;

export const AnchorsFileSchema = z.object({
  region: z.literal(REGION_ID),
  license: z.literal(CC0_URL),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  anchors: z.array(AnchorSchema).min(1),
});

export type AnchorsFile = z.infer<typeof AnchorsFileSchema>;

export const StartupSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.url(),
  city: z.string().optional(),
  summary: z.string().optional(),
});

export type Startup = z.infer<typeof StartupSchema>;

export const OrgsFileSchema = z.object({
  region: z.literal(REGION_ID),
  license: z.literal(CC0_URL),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  honestyNotice: z.string().min(1),
  nominateUrls: z.object({
    submit: z.url(),
    leaderboard: z.url(),
  }),
  startups: z.array(StartupSchema),
  resources: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      type: z.string(),
      stage: z.string(),
      substage: z.string(),
      city: z.string(),
      url: z.url(),
      description: z.string(),
      sourceUrl: z.url(),
      read: z.string(),
    }),
  ),
});

export type OrgsFile = z.infer<typeof OrgsFileSchema>;

export const MapLoopSchema = z.object({
  type: z.literal("Feature"),
  id: z.literal(REGION_ID),
  properties: z.object({
    id: z.literal(REGION_ID),
    name: z.string(),
    cities: z.array(z.string()),
    towns: z.array(z.string()),
    cityPoints: z.array(z.object({ name: z.string(), lon: z.number(), lat: z.number() })),
    townPoints: z.array(z.object({ name: z.string(), lon: z.number(), lat: z.number() })),
    roads: z.array(z.string()),
    area_sq_mi: z.number(),
    span_mi: z.number(),
    vs_silicon_valley: z.number(),
    method: z.string(),
    note: z.string(),
  }),
  geometry: z.object({
    type: z.literal("Polygon"),
    coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
  }),
});

export type MapLoop = z.infer<typeof MapLoopSchema>;

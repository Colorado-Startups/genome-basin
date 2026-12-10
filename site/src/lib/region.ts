import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  ANCHOR_KINDS,
  ANCHOR_KIND_LABELS,
  AnchorSchema,
  AnchorsFileSchema,
  CC0_URL,
  CORRIDOR_LABEL,
  CsRegionSchema,
  LEGACY_DOMAIN,
  MapLoopSchema,
  OrgsFileSchema,
  REGION_ID,
  SITE_URL,
  StartupSchema,
  type Anchor,
  type AnchorKind,
  type AnchorsFile,
  type CsRegion,
  type MapLoop,
  type OrgsFile,
  type Startup,
} from "./region-schema";

export {
  ANCHOR_KINDS,
  ANCHOR_KIND_LABELS,
  AnchorSchema,
  AnchorsFileSchema,
  CC0_URL,
  CORRIDOR_LABEL,
  CsRegionSchema,
  LEGACY_DOMAIN,
  MapLoopSchema,
  OrgsFileSchema,
  REGION_ID,
  SITE_URL,
  StartupSchema,
  type Anchor,
  type AnchorKind,
  type AnchorsFile,
  type CsRegion,
  type MapLoop,
  type OrgsFile,
  type Startup,
};

export interface GenomeBasinModel {
  region: CsRegion;
  allRegions: CsRegion[];
  anchorsData: AnchorsFile;
  orgsData: OrgsFile;
  mapLoop: MapLoop;
  rankBadge: string;
  footprintLine: string;
}

function findDataDir(): string {
  const candidates = [
    resolve(process.cwd(), "data"),
    resolve(process.cwd(), "../data"),
    resolve(dirname(fileURLToPath(import.meta.url)), "../../../data"),
    resolve(dirname(fileURLToPath(import.meta.url)), "../../../../data"),
  ];
  for (const dir of candidates) {
    if (existsSync(resolve(dir, "cs-regions.json"))) {
      return dir;
    }
  }
  throw new Error(`Could not locate data/cs-regions.json from ${process.cwd()}`);
}

export const DATA_DIR = findDataDir();

function readJson(filename: string): unknown {
  return JSON.parse(readFileSync(resolve(DATA_DIR, filename), "utf8"));
}

/** Build the Genome Basin view model from cs-regions, anchors, orgs, and map-loop inputs. */
export function buildRegionModel(
  csRegionsRaw: unknown,
  anchorsRaw: unknown,
  orgsRaw: unknown,
  mapLoopRaw: unknown,
): GenomeBasinModel {
  const regionsInput = Array.isArray(csRegionsRaw)
    ? csRegionsRaw
    : typeof csRegionsRaw === "object" && csRegionsRaw !== null && "regions" in csRegionsRaw
      ? (csRegionsRaw as { regions: unknown }).regions
      : csRegionsRaw;
  const allRegions = z.array(CsRegionSchema).min(1).parse(regionsInput);
  const region = allRegions.find((r) => r.id === REGION_ID);
  if (!region) {
    throw new Error(`Region "${REGION_ID}" missing from cs-regions.json`);
  }
  const anchorsData = AnchorsFileSchema.parse(anchorsRaw);
  const orgsData = OrgsFileSchema.parse(orgsRaw);
  const mapLoop = MapLoopSchema.parse(mapLoopRaw);

  const rankBadge = `#${region.activity.rank} of ${region.activity.totalRegions}`;
  const footprintLine = `${region.geography.areaSqMi} sq mi / ${region.geography.vsSiliconValley}x Silicon Valley`;

  return {
    region,
    allRegions,
    anchorsData,
    orgsData,
    mapLoop,
    rankBadge,
    footprintLine,
  };
}

let cachedModel: GenomeBasinModel | null = null;

/** Load and validate the canonical repository data files once per build/test run. */
export function getRegionModel(): GenomeBasinModel {
  cachedModel ??= buildRegionModel(
    readJson("cs-regions.json"),
    readJson("anchors.json"),
    readJson("orgs.json"),
    readJson("map-loop.json"),
  );
  return cachedModel;
}

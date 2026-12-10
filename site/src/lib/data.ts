import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CC0_URL, DATA_DIR, SITE_URL, getRegionModel } from "./region";

export interface DataIndexEntry {
  path: string;
  mediaType: string;
  description: string;
  sha256: string;
  bytes: number;
}

export interface DataIndexPayload {
  site: string;
  region: string;
  license: string;
  generated: string;
  files: DataIndexEntry[];
}

export function sha256Hex(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function readRawDataFile(name: string): string {
  return readFileSync(resolve(DATA_DIR, name), "utf8");
}

/** Return the exact raw JSON payloads served under /data/ and their SHA-256 manifest. */
export function buildDataBundle(): {
  csRegionsJson: string;
  anchorsJson: string;
  orgsJson: string;
  indexJson: string;
  index: DataIndexPayload;
} {
  const model = getRegionModel();
  const csRegionsJson = readRawDataFile("cs-regions.json");
  const anchorsJson = readRawDataFile("anchors.json");
  const orgsJson = readRawDataFile("orgs.json");

  const entries: DataIndexEntry[] = [
    {
      path: "/data/cs-regions.json",
      mediaType: "application/json",
      description: "Colorado Startups regions payload synced from coloradostartups.org/data/regions.json.",
      sha256: sha256Hex(csRegionsJson),
      bytes: Buffer.byteLength(csRegionsJson, "utf8"),
    },
    {
      path: "/data/anchors.json",
      mediaType: "application/json",
      description: "Verified Genome Basin medical, research, biomanufacturing, and health-system anchors.",
      sha256: sha256Hex(anchorsJson),
      bytes: Buffer.byteLength(anchorsJson, "utf8"),
    },
    {
      path: "/data/orgs.json",
      mediaType: "application/json",
      description: "Genome Basin startups (honest empty state when 0 verified) and Colorado Startups non-investor resources.",
      sha256: sha256Hex(orgsJson),
      bytes: Buffer.byteLength(orgsJson, "utf8"),
    },
  ];

  const index: DataIndexPayload = {
    site: SITE_URL,
    region: model.region.id,
    license: CC0_URL,
    generated: model.region.activity.asOf,
    files: entries,
  };

  return {
    csRegionsJson,
    anchorsJson,
    orgsJson,
    indexJson: `${JSON.stringify(index, null, 2)}\n`,
    index,
  };
}

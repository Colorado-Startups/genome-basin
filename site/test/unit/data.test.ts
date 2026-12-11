import { describe, expect, it } from "vitest";
import { buildDataBundle, sha256Hex } from "../../src/lib/data";
import { haversineMiles, insideRing, projectCorridorMap } from "../../src/lib/map";
import { buildRegionModel, getRegionModel } from "../../src/lib/region";

describe("Genome Basin data and dynamic cs-regions.json model", () => {
  it("loads valid region, 9 verified anchors, honest 0 startups, and map loop", () => {
    const model = getRegionModel();
    expect(model.region.id).toBe("genome-basin");
    expect(model.rankBadge).toBe("#6 of 6");
    expect(model.region.counts).toEqual({
      startups: 0,
      investors: 0,
      events: 0,
      resources: 3,
    });
    expect(model.orgsData.startups).toEqual([]);
    expect(model.anchorsData.anchors).toHaveLength(9);

    const anchorIds = model.anchorsData.anchors.map((a) => a.id);
    for (const requiredId of [
      "cu-anschutz-bioscience-5",
      "fitzsimons-innovation-community",
      "gates-biomanufacturing-facility",
      "cu-innovations",
      "uchealth",
      "childrens-hospital-colorado",
      "national-jewish-health",
      "denver-health",
      "csu-spur",
    ]) {
      expect(anchorIds).toContain(requiredId);
    }

    for (const csResId of model.region.resources) {
      expect(model.orgsData.resources.some((r) => r.id === csResId)).toBe(true);
    }
  });

  it("updates area, cities, rank badge, and counts dynamically when cs-regions.json refreshes", () => {
    const current = getRegionModel();
    const updatedRegions = current.allRegions.map((r) =>
      r.id === "genome-basin"
        ? {
            ...r,
            cities: ["Aurora", "Glendale", "Cherry Hills Village"],
            nearby: ["Sheridan", "Commerce City"],
            counts: { startups: 2, investors: 1, events: 3, resources: 4 },
            activity: { ...r.activity, rank: 5, score: 10 },
            geography: { ...r.geography, areaSqMi: 95, vsSiliconValley: 1 },
          }
        : r,
    );

    const refreshed = buildRegionModel(
      updatedRegions,
      current.anchorsData,
      current.orgsData,
      current.mapLoop,
    );
    expect(refreshed.rankBadge).toBe("#5 of 6");
    expect(refreshed.footprintLine).toBe("95 sq mi / 1x Silicon Valley");
    expect(refreshed.region.cities).toEqual(["Aurora", "Glendale", "Cherry Hills Village"]);
    expect(refreshed.region.counts).toEqual({
      startups: 2,
      investors: 1,
      events: 3,
      resources: 4,
    });
  });

  it("builds /data/index.json with matching SHA-256 digests", () => {
    const bundle = buildDataBundle();
    expect(bundle.index.files).toHaveLength(3);
    const byPath = new Map(bundle.index.files.map((f) => [f.path, f]));
    expect(byPath.get("/data/cs-regions.json")?.sha256).toBe(sha256Hex(bundle.csRegionsJson));
    expect(byPath.get("/data/anchors.json")?.sha256).toBe(sha256Hex(bundle.anchorsJson));
    expect(byPath.get("/data/orgs.json")?.sha256).toBe(sha256Hex(bundle.orgsJson));
  });

  it("projects the corridor SVG map and checks point-in-polygon geometry", () => {
    const model = getRegionModel();
    const svg = projectCorridorMap(model.mapLoop, model.anchorsData.anchors, model.region.cities);
    expect(svg.anchors).toHaveLength(9);
    expect(svg.polygonPoints.split(" ").length).toBeGreaterThan(20);

    for (let i = 0; i < svg.anchors.length; i++) {
      for (let j = i + 1; j < svg.anchors.length; j++) {
        const a = svg.anchors[i]!;
        const b = svg.anchors[j]!;
        const gap = Math.hypot(a.labelX - b.labelX, a.labelY - b.labelY);
        expect(gap, `Overlapping map pins ${a.anchor.id} and ${b.anchor.id}`).toBeGreaterThanOrEqual(18);
      }
    }

    const ring = model.mapLoop.geometry.coordinates[0]!;
    // Fitzsimons Innovation Community, CU Innovations, National Jewish Health, and Denver Health sit inside the 95 sq mi corridor polygon.
    expect(insideRing([-104.840847, 39.747813], ring)).toBe(true);
    expect(insideRing([-104.837587, 39.745191], ring)).toBe(true);
    expect(insideRing([-104.942378, 39.73921], ring)).toBe(true);
    expect(insideRing([-104.991209, 39.727328], ring)).toBe(true);
    // Downtown Colorado Springs sits well outside the corridor polygon.
    expect(insideRing([-104.8214, 38.8339], ring)).toBe(false);
    expect(haversineMiles(39.747813, -104.840847, 39.745191, -104.837587)).toBeLessThan(1);
  });
});

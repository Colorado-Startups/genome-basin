import type { Anchor, MapLoop } from "./region-schema";

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface CorridorAnchorMarker {
  anchor: Anchor;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
}

export interface CorridorSvgData {
  width: number;
  height: number;
  polygonPoints: string;
  anchors: CorridorAnchorMarker[];
  cities: Array<{ name: string; kind: "core" | "nearby"; x: number; y: number }>;
  bounds: { minLon: number; maxLon: number; minLat: number; maxLat: number };
}

/** Ray-casting check for whether [lon, lat] sits inside the polygon ring. */
export function insideRing(point: [number, number], ring: readonly [number, number][]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Great-circle distance in statute miles between two lat/lon points. */
export function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const BADGE_MIN_SPACING = 22;

/** Spread badge positions deterministically when nearby anchors cluster tightly (for example Aurora campus). */
function deconflictBadges(
  rawMarkers: Array<{ anchor: Anchor; x: number; y: number }>,
  width: number,
  height: number,
  pad: number,
): CorridorAnchorMarker[] {
  const placed: CorridorAnchorMarker[] = [];

  for (const item of rawMarkers) {
    let lx = item.x;
    let ly = item.y;
    const collides = (cx: number, cy: number) =>
      placed.some((other) => Math.hypot(cx - other.labelX, cy - other.labelY) < BADGE_MIN_SPACING);

    if (collides(lx, ly)) {
      let found = false;
      for (let radius = 24; radius <= 78 && !found; radius += 14) {
        for (let step = 0; step < 12; step++) {
          const angle = (-Math.PI / 2) + (step * Math.PI * 2) / 12;
          const cx = Number(Math.min(width - pad + 14, Math.max(pad - 14, item.x + Math.cos(angle) * radius)).toFixed(1));
          const cy = Number(Math.min(height - pad + 14, Math.max(pad - 14, item.y + Math.sin(angle) * radius)).toFixed(1));
          if (!collides(cx, cy)) {
            lx = cx;
            ly = cy;
            found = true;
            break;
          }
        }
      }
    }

    placed.push({ anchor: item.anchor, x: item.x, y: item.y, labelX: lx, labelY: ly });
  }

  return placed;
}

/** Project the Genome Basin polygon loop, cities, and 9 anchors onto a crisp SVG viewBox. */
export function projectCorridorMap(
  mapLoop: MapLoop,
  anchors: readonly Anchor[],
  coreCities: readonly string[],
): CorridorSvgData {
  const width = 800;
  const height = 460;
  const pad = 42;
  const ring = mapLoop.geometry.coordinates[0] ?? [];

  const allLons = [
    ...ring.map(([lon]) => lon),
    ...anchors.map((a) => a.location.lon),
    ...mapLoop.properties.cityPoints.map((c) => c.lon),
  ];
  const allLats = [
    ...ring.map(([, lat]) => lat),
    ...anchors.map((a) => a.location.lat),
    ...mapLoop.properties.cityPoints.map((c) => c.lat),
  ];

  const minLon = Math.min(...allLons) - 0.015;
  const maxLon = Math.max(...allLons) + 0.015;
  const minLat = Math.min(...allLats) - 0.012;
  const maxLat = Math.max(...allLats) + 0.012;

  const project = (lon: number, lat: number): ProjectedPoint => {
    const x = pad + ((lon - minLon) / (maxLon - minLon)) * (width - pad * 2);
    const y = height - pad - ((lat - minLat) / (maxLat - minLat)) * (height - pad * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  };

  const polygonPoints = ring
    .map(([lon, lat]) => {
      const p = project(lon, lat);
      return `${p.x},${p.y}`;
    })
    .join(" ");

  const projectedRaw = anchors.map((anchor) => ({
    anchor,
    ...project(anchor.location.lon, anchor.location.lat),
  }));
  const projectedAnchors = deconflictBadges(projectedRaw, width, height, pad);

  const coreSet = new Set(coreCities.map((c) => c.toLowerCase()));
  const allCityPoints = [...mapLoop.properties.cityPoints, ...mapLoop.properties.townPoints];
  const cities = allCityPoints
    .filter((pt) => pt.lon >= minLon && pt.lon <= maxLon && pt.lat >= minLat && pt.lat <= maxLat)
    .map((pt) => ({
      name: pt.name,
      kind: (coreSet.has(pt.name.toLowerCase()) ? "core" : "nearby") as "core" | "nearby",
      ...project(pt.lon, pt.lat),
    }));

  return {
    width,
    height,
    polygonPoints,
    anchors: projectedAnchors,
    cities,
    bounds: { minLon, maxLon, minLat, maxLat },
  };
}

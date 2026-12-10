import type { Anchor, MapLoop } from "./region";

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface CorridorSvgData {
  width: number;
  height: number;
  polygonPoints: string;
  anchors: Array<{ anchor: Anchor; x: number; y: number }>;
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

  const projectedAnchors = anchors.map((anchor) => ({
    anchor,
    ...project(anchor.location.lon, anchor.location.lat),
  }));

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

/** Mercator frame of the relief picture (public/world/relief.webp), shared by the 3D scene and the still map. */
const WEST = -12.6, EAST = 6.4, NORTH = 44.95, SOUTH = 34.4;
export const ASPECT = 0.754584;
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
/** Position inside the picture, from 0 to 1. */
export const toPicture = (lon: number, lat: number): [number, number] => [(lon - WEST) / (EAST - WEST), (merc(NORTH) - merc(lat)) / (merc(NORTH) - merc(SOUTH))];
export const toWorld = (lon: number, lat: number): [number, number] => { const [u, v] = toPicture(lon, lat); return [(u - 0.5) * 100, (v - 0.5) * 100 * ASPECT]; };

import { locations } from "../data/locations";
import { entrances } from "../data/roadNetwork";
import { worldPoint } from "../worldGeometry";

export { mapsUrl } from "../data/maps";
export const awards = [
  [1, "Langkah pertama"],
  [5, "Penjelajah muda"],
  [10, "Pemandu kampus"],
  [locations.length, "Ahli UMS"],
] as const;
export function recommend(id: string, visited: string[]) {
  const start = entrances.find((e) => e.id === id);
  if (!start) return;
  const origin = worldPoint(start.x, start.z);
  const nearest = entrances
    .filter((e) => e.id !== id && !visited.includes(e.id))
    .map((e) => ({
      id: e.id,
      d: origin.distanceToSquared(worldPoint(e.x, e.z)),
    }))
    .sort((a, b) => a.d - b.d)[0];
  return locations.find((l) => l.id === nearest?.id);
}

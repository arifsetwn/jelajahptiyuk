import { locations } from "../data/locations";
import { entrances } from "../data/roadNetwork";
import { worldPoint } from "../worldGeometry";

const pins: Record<string, string> = {
  L01: "vkyzs9oN4nku8kH3A",
  L15: "TkinPGw4xdJFhLZv7",
  L10: "grFDpmhABdrQ6R8k9",
  L11: "8MvzsaHGccJCQx1a8",
  L12: "sTz2kdKYCSWDqYVb7",
  L09: "EakJRNMSE4hXqBcg8",
  L14: "3okATBCvqj2Zomh8A",
  L07: "j2QEN7at9nJVp2WY6",
  L08: "13b8939AWx6MKgUu5",
  L05: "j1vpYsfyu5GrCF6Y9",
  L06: "yVyJcK7GD359STudA",
};
export function mapsUrl(place: (typeof locations)[number]) {
  return pins[place.id]
    ? "https://maps.app.goo.gl/" + pins[place.id]
    : "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(
          place.mapLabel + " FKIP Universitas Muhammadiyah Surakarta",
        );
}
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

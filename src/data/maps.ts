import type { CampusLocation } from "../types";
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
export function mapsUrl(place: CampusLocation) {
  return pins[place.id]
    ? "https://maps.app.goo.gl/" + pins[place.id]
    : "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(
          place.mapLabel + " FKIP Universitas Muhammadiyah Surakarta",
        );
}

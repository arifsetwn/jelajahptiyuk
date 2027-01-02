export const formatPlayCount = (plays: number) =>
  `Dimainkan ${plays.toLocaleString("id-ID")} kali`;

export async function fetchPlayCount() {
  try {
    const response = await fetch("/api/stats");
    if (!response.ok) return "";
    const { plays } = await response.json();
    return Number.isSafeInteger(plays) && plays >= 0 ? formatPlayCount(plays) : "";
  } catch {
    return "";
  }
}

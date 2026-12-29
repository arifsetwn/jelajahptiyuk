const mode =
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("benchmark");
export const benchmark = mode === "light" || mode === "detail" ? mode : null;

// Historical benchmark presets keep their original surfaces.
export const legacySurfaces =
  !!benchmark &&
  new URLSearchParams(window.location.search).get("materials") === "original";

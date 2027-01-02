// Production versions are injected by Vite. Development serves source files.
export function modelUrl(id: string) {
  const version = import.meta.env.PTI_MODEL_VERSIONS?.[id];
  return import.meta.env.BASE_URL + "models/" + id + ".glb" + (version ? "?v=" + version : "");
}

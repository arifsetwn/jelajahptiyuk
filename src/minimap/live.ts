import { Vector3 } from "three";
// Single scene, sampled by the HUD without React updates per physics step.
export const live = {
  facing: new Vector3(0, 0, -1),
  camera: new Vector3(0, 0, -1),
  bus: new Vector3(),
  blueBus: new Vector3(),
  motor: new Vector3(),
  car: new Vector3(),
  becak: new Vector3(),
  parade: new Vector3(),
  bread: new Vector3(),
  train: new Vector3(),
};

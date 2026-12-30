import { BODY_HEIGHT } from "../data/assetMetrics";
import { Euler, Quaternion, Vector3 } from "three";
import { worldSurfaceTilt, worldPoint } from "../worldGeometry";
import { BASKET_DISTANCE, BASKET_OFFSETS, type SportKind } from "./game";

export const courtSite = (kind: SportKind): [number, number] =>
  kind === "basket" ? [-32, 73] : [16, -76];
export const courtOrigin = (kind: SportKind) =>
  worldPoint(...courtSite(kind), 0.08);
export const courtRotation = (kind: SportKind) =>
  new Quaternion().setFromEuler(
    new Euler(...worldSurfaceTilt(...courtSite(kind))),
  );
export const courtPoint = (kind: SportKind, x: number, y: number, z: number) =>
  new Vector3(x, y, z)
    .applyQuaternion(courtRotation(kind))
    .add(courtOrigin(kind));
export const sportStand = (kind: SportKind, attempt: number) =>
  kind === "basket"
    ? courtPoint(
        kind,
        BASKET_OFFSETS[attempt] ?? 0,
        0.25,
        BASKET_DISTANCE[attempt] ?? 1.9,
      )
    : courtPoint(kind, 0, 0.25, 1.8);
export const sportBody = (kind: SportKind, attempt: number) =>
  sportStand(kind, attempt).add(
    new Vector3(0, BODY_HEIGHT, 0).applyQuaternion(courtRotation(kind)),
  );
export const sportRotation = (kind: SportKind) =>
  courtRotation(kind).multiply(
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI),
  );
export const sportPrompt = (kind: SportKind) =>
  kind === "basket" ? courtPoint(kind, -4.2, 0.1, 0) : courtPoint(kind, 0, 0.1, 6);

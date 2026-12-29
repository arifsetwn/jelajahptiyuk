import { BODY_HEIGHT } from '../data/assetMetrics';
import { Euler, Quaternion, Vector3 } from 'three';
import { worldSurfaceTilt, worldPoint } from '../worldGeometry';
import { dockDrop, floatDrop } from '../lake';
export const LAKE_ORIGIN = worldPoint(26,10);
export const LAKE_ROTATION = new Quaternion().setFromEuler(new Euler(...worldSurfaceTilt(26,10)));
export const lakePoint = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(LAKE_ROTATION).add(LAKE_ORIGIN);
export const FISHING_STAND = lakePoint(0, .3 + dockDrop, 7.7);
export const FISHING_FLOAT = lakePoint(0, .14 + floatDrop, 4.8);
export const FISHING_ROTATION = LAKE_ROTATION.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI));

export const FISHING_BODY = FISHING_STAND.clone().add(new Vector3(0, BODY_HEIGHT, 0).applyQuaternion(FISHING_ROTATION));

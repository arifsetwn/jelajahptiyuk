import { describe, expect, it } from "vitest";
import {worldPoint,worldSurfaceTilt,mapPoint} from './worldGeometry';
import {Euler} from 'three';
describe('arc coordinate projection',()=>{
 it.each([[0,0],[26,10],[-36,48],[0,-64],[21,-20]])('inverts and aligns %s, %s',(x,z)=>{
  const n=surface(x,z);
  expect(n.length()).toBeCloseTo(1,8);
  expect(mapPoint(n).x).toBeCloseTo(x);
  expect(mapPoint(n).z).toBeCloseTo(z);
  expect(UP.clone().applyEuler(new Euler(...worldSurfaceTilt(x,z))).distanceTo(n)).toBeLessThan(1e-8);
  for(const tang of [worldPoint(x+.001,z).sub(worldPoint(x-.001,z)),worldPoint(x,z+.001).sub(worldPoint(x,z-.001))])expect(n.dot(tang)).toBeCloseTo(0,8);
 });
});
import { Quaternion, Vector3 } from "three";
import { advance, UP, WORLD_RADIUS, surface, atHeight } from "./worldGeometry";

it("transports a walking frame across both poles and back without a flip", () => {
  let frame = new Quaternion();
  const count = 720;
  for (let i = 1; i <= count; i++) {
    const next = advance(frame, 0, -1, (2 * Math.PI * WORLD_RADIUS) / count);
    expect(frame.angleTo(next)).toBeLessThan(0.01);
    frame = next;
    if (i === 360) expect(UP.clone().applyQuaternion(frame).y).toBeCloseTo(-1);
  }
  expect(frame.angleTo(new Quaternion())).toBeCloseTo(0);
  expect(atHeight(surface(0,0,true)).distanceTo(new Vector3(0,-2*WORLD_RADIUS,0))).toBeLessThan(1e-8);
});

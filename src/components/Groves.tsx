import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Object3D,
  Vector3,
} from "three";
import { lakePoint } from "../fishing/geometry";
import { groundY, shore } from "../lake";
import { CENTER, UP } from "../worldGeometry";
import { trees, shorelineTrees } from "../data/treeSites";
import { worldPoint, worldSurfaceTilt } from "../worldGeometry";
import { useExperience } from "../store/useExperience";
import { Facade } from "./landmarkGeometry";

function crown(variant: number, layers: number) {
  const m = new Facade();
  const h = [3.15, 3.65, 3.4][variant];
  const radius = [1.22, 0.95, 1.1][variant];
  m.add(
    new CylinderGeometry(0.075, 0.19, h, 7).translate(0, h / 2 - 0.12, 0),
    "#70523d",
  );
  m.add(
    new IcosahedronGeometry(1, layers ? 1 : 0)
      .scale(radius, 1.2, radius)
      .translate(0, h, 0),
    "#487645",
  );
  for (let i = 0; i < layers; i++) {
    const angle = i * 2.4 + variant;
    const x = Math.sin(angle) * radius * 0.74,
      z = Math.cos(angle) * radius * 0.74;
    const y = h - 0.6 + (1.52 * i) / layers;
    if (i < 4) {
      m.beam([0, h - 1.64, 0], [x, y, z], 0.11, "#765840");
      m.beam([0, 0.26, 0], [x * 0.53, 0, z * 0.53], 0.13, "#694c37");
    }
    m.add(
      new IcosahedronGeometry(0.72, layers > 5 ? 1 : 0)
        .scale(1, 0.84 + variant * 0.15, 0.93)
        .rotateY(angle)
        .translate(x, y, z),
      ["#416940", "#527849", "#658747", "#79974e"][
        Math.floor((i * 4) / layers)
      ],
    );
  }
  return m.finish();
}

function Grove({ variant }: { variant: number }) {
  const detail = useExperience((s) => s.quality === "detail");
  const near = useRef<InstancedMesh>(null),
    far = useRef<InstancedMesh>(null);
  const data = useMemo(() => {
    const sites = trees.flatMap(([x, z], i) => {
      if (i % 3 !== variant) return [];
      const model = new Object3D();
      model.position.copy(worldPoint(x, z));
      model.rotation.set(...worldSurfaceTilt(x, z));
      model.rotateY(i * 2.4);
      model.scale.setScalar(0.86 + ((i * 7) % 11) * 0.025);
      model.updateMatrix();
      return [model];
    });
    // Share the campus instances with the shoreline, leaving the dock open.
    for (const i of shorelineTrees(detail)) {
      if (i % 3 !== variant) continue;
      const { x, z } = shore[i];
      const tree = new Object3D();
      tree.position.copy(lakePoint(x, groundY(x, z) + 0.1, z));
      tree.quaternion.setFromUnitVectors(
        UP,
        tree.position.clone().sub(CENTER).normalize(),
      );
      tree.rotateY(i * 2.4);
      tree.scale.setScalar(0.79);
      tree.updateMatrix();
      sites.push(tree);
    }
    return {
      sites,
      close: crown(variant, detail ? 9 : 5),
      distant: crown(variant, 0),
      last: new Vector3(Infinity, 0, 0),
    };
  }, [variant, detail]);
  useFrame(({ camera }) => {
    const a = near.current,
      b = far.current;
    if (!a || !b || data.last.distanceToSquared(camera.position) < 1) return;
    data.last.copy(camera.position);
    a.count = b.count = 0;
    for (const site of data.sites) {
      const distance = site.position.distanceToSquared(data.last);
      if (distance > 60 * 60 && data.last.distanceToSquared(CENTER) < 49 * 49)
        continue;
      const mesh = distance < (detail ? 900 : 484) ? a : b;
      mesh.setMatrixAt(mesh.count++, site.matrix);
    }
    for (const mesh of [a, b]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  });
  return (
    <>
      <instancedMesh
        ref={near}
        args={[data.close, undefined, data.sites.length]}
        castShadow={detail}
        receiveShadow
      >
        <meshStandardMaterial vertexColors roughness={1} />
      </instancedMesh>
      <instancedMesh
        ref={far}
        args={[data.distant, undefined, data.sites.length]}
      >
        <meshLambertMaterial vertexColors />
      </instancedMesh>
    </>
  );
}
export function Groves() {
  return (
    <>
      {[0, 1, 2].map((v) => (
        <Grove key={v} variant={v} />
      ))}
    </>
  );
}

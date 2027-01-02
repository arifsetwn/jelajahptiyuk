import { Nearby } from "./Nearby";
import { LAKE_ORIGIN } from "../fishing/geometry";
import { worldPoint } from "../worldGeometry";
import { canteen } from "../data/roadNetwork";
import { EDU_SCALE } from "../data/roadNetwork";
import { legacySurfaces } from "../data/visualMode";
import { useBuildingMaterials } from "./SurfaceMaterial";
import { LakeLife, CanteenTables } from "./LakesideDetails";
import { useEffect, useMemo } from "react";
import { CanvasTexture, PlaneGeometry, DoubleSide, SRGBColorSpace } from "three";
import { landmarkGeometry, type LandmarkId } from "./landmarkGeometry";

const letter = (id: string) => ({
  y: 1.57,
  z: 2.245,
  w: 1.88,
  h: 0.32,
  lines: ["GEDUNG " + id],
  ink: "#fff1c4",
});
const signs = {
  walidah: {y:1.645,z:5.96,w:6.4,h:0.32,lines:["GEDUNG INDUK SITI WALIDAH"],ink:"#20334a"},
  riverside: {y:0.59,z:0.14,w:11.7,h:0.53,lines:["UNIVERSITAS MUHAMMADIYAH SURAKARTA"],ink:"#ffffff"},
  pasar: {
    y: 3.77,
    z: 3.52,
    w: 3.12,
    h: 0.48,
    lines: ["PASAR GEDE"],
    ink: "#53342c",
  },
  keraton: {
    y: 3.69,
    z: 3.52,
    w: 4,
    h: 0.33,
    lines: ["KERATON SURAKARTA"],
    ink: "#205566",
  },
  pura: {
    y: 2.81,
    z: 3.52,
    w: 3.26,
    h: 0.27,
    lines: ["PURA MANGKUNEGARAN"],
    ink: "#ffe085",
  },
  agung: {
    y: 2.83,
    z: 4.29,
    w: 3.84,
    h: 0.31,
    lines: ["MASJID AGUNG SURAKARTA"],
    ink: "#23517e",
  },
  loji: {
    y: 2.66,
    z: 3.44,
    w: 2.8,
    h: 0.29,
    lines: ["LOJI GANDRUNG"],
    ink: "#493630",
  },
  manahan: {
    y: 1.09,
    z: 4.89,
    w: 4.14,
    h: 0.38,
    lines: ["STADION MANAHAN"],
    ink: "#fff5ce",
  },
  slamet: {
    y: 1.32,
    z: 0.8,
    w: 1.35,
    h: 0.23,
    lines: ["SLAMET RIYADI"],
    ink: "#f5ce71",
  },
  library: {
    y: 2.48,
    z: 2.21,
    w: 3.8,
    h: 0.42,
    lines: ["PERPUSTAKAAN"],
    ink: "#faf7ed",
  },
  mmc: {
    x: -0.72,
    y: 3.06,
    z: 1.68,
    w: 1.57,
    h: 0.39,
    lines: ["MMC", "MEDICAL CENTER"],
    ink: "#ffffff",
  },
  sudalmiyah: {
    y: 3.71,
    z: 2.23,
    w: 4.05,
    h: 0.33,
    lines: ["MASJID HJ. SUDALMIYAH RAIS"],
    ink: "#fff6cc",
  },
  hospital: {
    y: 6.41,
    z: 2.44,
    w: 5,
    h: 0.34,
    lines: ["RS UMS A.R. FACHRUDDIN"],
    ink: "#ffffff",
  },
  igd: {
    x: 1.84,
    y: 0.73,
    z: 2.84,
    w: 1.36,
    h: 0.53,
    lines: ["IGD"],
    ink: "#bd2933",
  },
  kantin: {
    y: 2.72,
    z: 2.44,
    w: 3.9,
    h: 0.32,
    lines: ["KANTIN TEPI DANAU"],
    ink: "#fffadc",
  },
  b: letter("B"),
  c: letter("C"),
  e: letter("E"),
  pti: {
    y: 2.13,
    z: 1.86,
    w: 3.31,
    h: 0.4,
    lines: ["KANTOR PRODI PTI"],
    ink: "#fff4c9",
  },
  auditorium: {
    y: 1.35,
    z: 5.22,
    w: 1.85,
    h: 0.53,
    lines: ["Auditorium", "MOHAMMAD DJAZMAN"],
    ink: "#f0ce85",
  },
  masjid: {
    x: -0.49,
    y: 3.75,
    z: 1.61,
    w: 3.88,
    h: 0.3,
    lines: ["MASJID FADHLURRAHMAN"],
    ink: "#ffffff",
  },
  griya: {
    x: 0.63,
    y: 4.26,
    z: 2.39,
    w: 3.23,
    h: 0.42,
    lines: ["GRIYA MAHASISWA"],
    ink: "#af3030",
  },

  gate: {
    y: 4.28,
    z: 0.61,
    w: 7.26,
    h: 1.14,
    lines: ["UNIVERSITAS MUHAMMADIYAH", "SURAKARTA"],
    ink: "#f6efd9",
  },
  store: {
    y: 2.33,
    z: 2.27,
    w: 3.36,
    h: 0.49,
    lines: ["UMS Store"],
    ink: "#39823c",
  },
  eduBadge: {y:0.64,z:5.07,w:0.7,h:0.25,lines:["UMS"],ink:"#153c86"},
  edutorium: {
    y: 4.96,
    z: 4.43,
    w: 3.73,
    h: 0.52,
    lines: ["Edutorium UMS"],
    ink: "#153c86",
  },
};
export function Sign({ id }: { id: keyof typeof signs }) {
  const spec = signs[id];
  const { y, z, w, h, lines, ink } = spec;
  const x = "x" in spec ? spec.x : 0;
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((1024 * h) / w);
    const ctx = canvas.getContext("2d")!;
    const row = canvas.height / lines.length;
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + Math.round(row * 0.84) + "px Arial";
    lines.forEach((line, i) =>
      ctx.fillText(line, 512, row * (i + 0.52), id === "gate" ? 798 : 985),
    );
    if (id === "gate") {
      for (const x of [60, 964]) {
        ctx.translate(x, row);
        ctx.fillStyle = "#d1b46a";
        for (let i = 0; i < 16; i++) {
          ctx.rotate(Math.PI / 8);
          ctx.fillRect(-3, 24, 6, 21);
        }
        ctx.beginPath();
        ctx.arc(0, 0, 29, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#214169";
        ctx.font = "bold 20px Arial";
        ctx.fillText("UMS", 0, 1);
        ctx.resetTransform();
      }
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [id, lines, w, h, ink]);
  const panel = useMemo(() => {
    const geometry = new PlaneGeometry(w,h,id==="walidah"?48:1);
    if(id==="walidah"){
      const p=geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=p.getX(i)/z;
        p.setXYZ(i,z*Math.sin(a),p.getY(i),z*(Math.cos(a)-1));
      }
    }
    return geometry;
  },[id,w,h,z]);
  useEffect(()=>()=>panel.dispose(),[panel]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[x, y, z]}>
      <primitive object={panel} attach="geometry" />
      <meshBasicMaterial
        map={texture}
        transparent
        alphaTest={0.25}
        toneMapped={false}
      />
    </mesh>
  );
}
export function Landmark({
  id,
  far = false,
}: {
  id: LandmarkId;
  far?: boolean;
}) {
  const geometry = useMemo(
    () => landmarkGeometry(id, far, !legacySurfaces),
    [id, far],
  );
  const materials = useBuildingMaterials(id === "gate");
  return (
    <group scale={id === "edutorium" ? EDU_SCALE : 1}>
      {materials && geometry.groups.length ? (
        <mesh geometry={geometry} material={materials} castShadow receiveShadow />
      ) : (
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.82} />
        </mesh>
      )}
      {!far && id === "pti" && <PtiCreativeLogo />}
      {!far && id === "edutorium" && <Sign id="eduBadge" />}
      {!far && id === "hospital" && <Sign id="igd" />}
      {!far && id === "danau" && <Nearby at={LAKE_ORIGIN}><LakeLife /></Nearby>}
      {!far && id === "kantin" && <Nearby at={worldPoint(canteen.x,canteen.z)}><CanteenTables /></Nearby>}
      {!far && id !== "danau" && <Sign id={id} />}
    </group>
  );
}
function PtiCreativeLogo() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 420;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = "#f0f1ef";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#116bd2";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "900 250px Arial, sans-serif";
      context.fillText("PTI", 555, 160);

      context.fillStyle = "#ffd51f";
      context.beginPath();
      context.arc(830, 105, 88, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "#116bd2";
      context.beginPath();
      context.moveTo(850, 95);
      context.lineTo(948, 168);
      context.lineTo(900, 176);
      context.lineTo(924, 224);
      context.lineTo(892, 240);
      context.lineTo(868, 190);
      context.lineTo(832, 224);
      context.closePath();
      context.fill();

      context.font = "800 104px Arial, sans-serif";
      context.letterSpacing = "26px";
      context.fillText("KREATIF", 580, 335);
    }
    const logoTexture = new CanvasTexture(canvas);
    logoTexture.colorSpace = SRGBColorSpace;
    logoTexture.anisotropy = 4;
    return logoTexture;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0.78, 1.15, 1.44]} castShadow>
      <planeGeometry args={[1.7, 0.6]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

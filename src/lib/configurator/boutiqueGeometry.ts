import * as THREE from "three";

/**
 * Procedural 3D geometry for the Boutique pieces that had no 3D
 * model (user 2026-12-18: add 3D to the rest of the products).
 * Shapes follow each product's photo; sizes are the middle
 * catalogue dimension (boutiqueDimensions.ts), cm, y-up, centred
 * on the origin, sitting on y = 0. Shared by Boutique3DViewer
 * (the 360 view) and the AR generator (Voir chez vous), so the
 * AR model is exactly the model on screen, for every stone.
 */

export type Boutique3DId =
  | "smyrna"
  | "claros"
  | "gordion"
  | "nicaea"
  | "kibyra"
  | "parion"
  | "assos"
  | "perge"
  | "limyra"
  | "priene"
  | "laodicea"
  | "xanthos"
  | "miletus"
  | "patara"
  | "aigai"
  | "sinope"
  | "ephesus"
  | "melitene"
  | "selge";

/** Base footprint (cm) per piece — the AR popup defaults. */
export const BOUTIQUE_3D_BASE_SIZE: Record<
  Boutique3DId,
  { a: number; b: number; round?: boolean }
> = {
  smyrna: { a: 45, b: 40 },
  claros: { a: 40, b: 40, round: true },
  gordion: { a: 100, b: 100, round: true },
  nicaea: { a: 120, b: 70 },
  kibyra: { a: 120, b: 70 },
  parion: { a: 120, b: 70 },
  assos: { a: 100, b: 100, round: true },
  perge: { a: 180, b: 90 },
  limyra: { a: 130, b: 130, round: true },
  priene: { a: 180, b: 90 },
  laodicea: { a: 180, b: 90 },
  xanthos: { a: 130, b: 30 },
  miletus: { a: 130, b: 30 },
  patara: { a: 130, b: 30 },
  aigai: { a: 130, b: 30 },
  sinope: { a: 180, b: 90 },
  ephesus: { a: 180, b: 90 },
  melitene: { a: 180, b: 85 },
  selge: { a: 120, b: 60 },
};

/**
 * Box-projected UVs in world space (same rule as the other
 * viewers): one texture spans the whole face, side faces sample
 * a centre slice so veins run unbroken over the edge.
 */
export function boxProjectUVs(
  geometry: THREE.BufferGeometry,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
) {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const nor = geometry.attributes.normal as THREE.BufferAttribute;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = (x + sizeX / 2) / sizeX;
      v = (z + sizeZ / 2) / sizeZ;
    } else if (nx >= nz) {
      u = (z + sizeZ / 2) / sizeZ;
      v = 0.5 + (y - sizeY / 2) / sizeX;
    } else {
      u = (x + sizeX / 2) / sizeX;
      v = 0.5 + (y - sizeY / 2) / sizeX;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

type Add = (geometry: THREE.BufferGeometry) => THREE.Mesh;

function makeAdd(
  meshes: THREE.Mesh[],
  material: THREE.Material,
  size: [number, number, number],
): Add {
  return (geometry) => {
    boxProjectUVs(geometry, size[0], size[1], size[2]);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes.push(mesh);
    return mesh;
  };
}

function box(
  add: Add,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(x, y, z);
  return add(geo);
}

function cylinder(
  add: Add,
  rTop: number,
  rBottom: number,
  h: number,
  x: number,
  y: number,
  z: number,
  flutes = 0,
) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, h, 64, 1);
  if (flutes > 0) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const r = Math.hypot(px, pz);
      if (r < 0.01) continue;
      const angle = Math.atan2(pz, px);
      const scale = 1 + 0.035 * Math.cos(angle * flutes);
      pos.setX(i, px * scale);
      pos.setZ(i, pz * scale);
    }
    geo.computeVertexNormals();
  }
  geo.translate(x, y, z);
  return add(geo);
}

function sphere(add: Add, r: number, x: number, y: number, z: number) {
  const geo = new THREE.SphereGeometry(r, 48, 32);
  geo.translate(x, y, z);
  return add(geo);
}

/** Flat top from a 2D outline (x/z plane), extruded to thickness. */
function extrudedTop(
  add: Add,
  shape: THREE.Shape,
  thickness: number,
  topY: number,
) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.4,
    bevelSegments: 2,
    curveSegments: 48,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, topY, 0);
  return add(geo);
}

function ovalShape(a: number, b: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, a / 2, b / 2, 0, Math.PI * 2);
  return shape;
}

function roundedRectShape(a: number, b: number, r: number): THREE.Shape {
  const x = -a / 2;
  const y = -b / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + a - r, y);
  shape.quadraticCurveTo(x + a, y, x + a, y + r);
  shape.lineTo(x + a, y + b - r);
  shape.quadraticCurveTo(x + a, y + b, x + a - r, y + b);
  shape.lineTo(x + r, y + b);
  shape.quadraticCurveTo(x, y + b, x, y + b - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** Wavy organic outline (Nicaea top, Patara legs read). */
function wavyShape(a: number, b: number, waves: number, amp: number) {
  const shape = new THREE.Shape();
  const steps = 96;
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const wobble = 1 + amp * Math.sin(t * waves);
    const x = Math.cos(t) * (a / 2) * wobble;
    const y = Math.sin(t) * (b / 2) * wobble;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape;
}

/** Freestanding bathtub: lathe bowl scaled to an oval footprint. */
function bathtub(
  add: Add,
  length: number,
  width: number,
  height: number,
  fluted: boolean,
  rimWave: boolean,
) {
  const R = width / 2;
  const profile: Array<[number, number]> = [
    [0, 6],
    [R * 0.55, 5],
    [R * 0.8, 6],
    [R * 0.93, 14],
    [R * 0.99, height * 0.55],
    [R, height - 3],
    [R * 0.98, height],
    [R * 0.9, height],
    [R * 0.88, height - 4],
    [R * 0.84, height * 0.5],
    [R * 0.72, 16],
    [R * 0.45, 12],
    [0, 12],
  ];
  const geo = new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    72,
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    let px = pos.getX(i);
    let py = pos.getY(i);
    let pz = pos.getZ(i);
    const r = Math.hypot(px, pz);
    if (fluted && r > 1) {
      const angle = Math.atan2(pz, px);
      const scale = 1 + 0.022 * Math.cos(angle * 36);
      px *= scale;
      pz *= scale;
    }
    // Oval footprint.
    px *= length / width;
    // Sinope: the rim rises at both ends, dips in the middle.
    if (rimWave && py > height - 6) {
      const endness = Math.min(1, Math.abs(px) / (length / 2));
      py += 7 * endness * endness * ((py - (height - 6)) / 6);
    }
    pos.setXYZ(i, px, py, pz);
  }
  geo.computeVertexNormals();
  return add(geo);
}

export function buildBoutiqueMeshes(
  id: Boutique3DId,
  material: THREE.Material,
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];

  switch (id) {
    case "smyrna": {
      // Two-drawer side table 45 x 40 x 55: carcass + drawer fronts.
      const add = makeAdd(meshes, material, [45, 55, 40]);
      box(add, 45, 3, 40, 0, 53.5, 0);
      box(add, 45, 3, 40, 0, 1.5, 0);
      box(add, 3, 49, 40, -21, 27.5, 0);
      box(add, 3, 49, 40, 21, 27.5, 0);
      box(add, 39, 49, 3, 0, 27.5, -18.5);
      box(add, 38, 22, 2, 0, 40, 19);
      box(add, 38, 22, 2, 0, 16, 19);
      break;
    }
    case "claros": {
      // Round top Ø40 x 50 on a cross base.
      const add = makeAdd(meshes, material, [40, 50, 40]);
      cylinder(add, 20, 20, 3, 0, 48.5, 0);
      box(add, 34, 47, 3, 0, 23.5, 0);
      box(add, 3, 47, 34, 0, 23.5, 0);
      break;
    }
    case "gordion": {
      // Round top Ø100 x 33 on three sphere legs.
      const add = makeAdd(meshes, material, [100, 33, 100]);
      cylinder(add, 50, 50, 4, 0, 31, 0);
      for (const deg of [90, 210, 330]) {
        const t = (deg * Math.PI) / 180;
        sphere(add, 14.5, Math.cos(t) * 32, 14.5, Math.sin(t) * 32);
      }
      break;
    }
    case "nicaea": {
      // Wavy top 120 x 70 x 33 on four sphere legs.
      const add = makeAdd(meshes, material, [120, 33, 70]);
      extrudedTop(add, wavyShape(118, 68, 5, 0.045), 4, 33);
      for (const x of [-42, 42])
        for (const z of [-20, 20]) sphere(add, 14.5, x, 14.5, z);
      break;
    }
    case "kibyra": {
      // Rectangular tray top 120 x 70 x 33, raised back edge,
      // four slab legs.
      const add = makeAdd(meshes, material, [120, 40, 70]);
      box(add, 120, 4, 70, 0, 31, 0);
      box(add, 120, 9, 3, 0, 36, -33.5);
      for (const x of [-52, 52])
        for (const z of [-27, 27]) box(add, 8, 29, 8, x, 14.5, z);
      break;
    }
    case "parion": {
      // Long slab 120 x 70 x 33 on two slab legs.
      const add = makeAdd(meshes, material, [120, 33, 70]);
      box(add, 120, 5, 70, 0, 30.5, 0);
      box(add, 5, 28, 62, -52, 14, 0);
      box(add, 5, 28, 62, 52, 14, 0);
      break;
    }
    case "assos": {
      // Round top Ø100 x 33 on a fluted cylindrical pedestal.
      const add = makeAdd(meshes, material, [100, 33, 100]);
      cylinder(add, 50, 50, 4, 0, 31, 0);
      cylinder(add, 17, 19, 29, 0, 14.5, 0, 28);
      break;
    }
    case "perge":
    case "priene":
    case "laodicea": {
      // Oval dining top 180 x 90 x 75 on two cylinder legs
      // (Priene fluted, Laodicea oval legs).
      const add = makeAdd(meshes, material, [180, 75, 90]);
      extrudedTop(add, ovalShape(180, 90), 4, 75);
      for (const x of [-58, 58]) {
        if (id === "laodicea") {
          const leg = cylinder(add, 11, 11, 71, 0, 35.5, 0);
          leg.geometry.scale(1.5, 1, 1);
          leg.geometry.translate(x, 0, 0);
        } else {
          cylinder(add, 13, 13, 71, x, 35.5, 0, id === "priene" ? 24 : 0);
        }
      }
      break;
    }
    case "limyra": {
      // Round top Ø130 x 75 on a conical pedestal.
      const add = makeAdd(meshes, material, [130, 75, 130]);
      cylinder(add, 65, 65, 4, 0, 73, 0);
      cylinder(add, 16, 26, 71, 0, 35.5, 0);
      break;
    }
    case "xanthos": {
      // T console 130 x 30 x 80: slab top, central slab leg.
      const add = makeAdd(meshes, material, [130, 80, 30]);
      box(add, 130, 6, 30, 0, 77, 0);
      box(add, 44, 74, 24, 0, 37, 0);
      break;
    }
    case "miletus": {
      // Console 130 x 30 x 80: slab top on two slab legs.
      const add = makeAdd(meshes, material, [130, 80, 30]);
      box(add, 130, 6, 30, 0, 77, 0);
      box(add, 6, 74, 28, -60, 37, 0);
      box(add, 6, 74, 28, 60, 37, 0);
      break;
    }
    case "patara": {
      // Console 130 x 30 x 80: wavy apron, wavy slab legs.
      const add = makeAdd(meshes, material, [130, 80, 30]);
      box(add, 130, 6, 30, 0, 77, 0);
      // Apron with a scalloped lower edge (extruded front profile).
      const apron = new THREE.Shape();
      apron.moveTo(-65, 74);
      apron.lineTo(65, 74);
      apron.lineTo(65, 66);
      for (let i = 0; i <= 24; i += 1) {
        const x = 65 - (i / 24) * 130;
        apron.lineTo(x, 66 - 4 * Math.abs(Math.sin((i / 24) * Math.PI * 3)));
      }
      apron.lineTo(-65, 74);
      const apronGeo = new THREE.ExtrudeGeometry(apron, {
        depth: 26,
        bevelEnabled: false,
        curveSegments: 24,
      });
      apronGeo.translate(0, 0, -13);
      add(apronGeo);
      for (const x of [-52, 52]) {
        // Wavy leg: stacked offset slabs read as the wave.
        for (let i = 0; i < 6; i += 1) {
          const y = 6 + i * 11;
          const offset = 3 * Math.sin(i * 1.1);
          box(add, 14, 12, 24, x + offset, y, 0);
        }
      }
      break;
    }
    case "aigai": {
      // Console 130 x 30 x 80 on two columns of stacked spheres.
      const add = makeAdd(meshes, material, [130, 80, 30]);
      box(add, 130, 6, 30, 0, 77, 0);
      for (const x of [-48, 48]) {
        for (let i = 0; i < 5; i += 1) {
          sphere(add, 8.5 - (i % 2) * 1.2, x, 8 + i * 14.5, 0);
        }
      }
      break;
    }
    case "sinope":
    case "ephesus":
    case "melitene": {
      const length = 180;
      const width = id === "melitene" ? 85 : 90;
      const add = makeAdd(meshes, material, [length, 67, width]);
      bathtub(
        add,
        length,
        width,
        60,
        id === "melitene",
        id === "sinope",
      );
      if (id === "sinope") box(add, 110, 5, 55, 0, 2.5, 0);
      break;
    }
    case "selge": {
      // Desk 120 x 60 x 75: curved top on two curved slab legs.
      const add = makeAdd(meshes, material, [120, 75, 60]);
      extrudedTop(add, roundedRectShape(120, 60, 14), 4, 75);
      for (const x of [-52, 52]) {
        box(add, 5, 71, 44, x, 35.5, 0);
        box(add, 5, 71, 10, x, 35.5, 24);
      }
      break;
    }
  }
  return meshes;
}

"use client";

// Texture murale object 3D (2026-12-20, user): colonnes / urnes /
// balustrades / cheminées as real procedural shapes (lathe profiles
// + boxes), popular dimensions estimated. No AR.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type TextureObjectKind =
  | "colonne-ronde-cannelee"
  | "urne-classique-1";

const STONE = "#d9c8ae";

function lathe(points: [number, number][], flutes = 0) {
  const pts = points.map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 96);
  if (flutes > 0) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 0.01) continue;
      const a = Math.atan2(z, x);
      const f = 1 - 0.13 * Math.pow(0.5 + 0.5 * Math.cos(a * flutes), 1.6);
      pos.setX(i, x * f);
      pos.setZ(i, z * f);
    }
    geo.computeVertexNormals();
  }
  return geo;
}

function build(kind: TextureObjectKind, mat: THREE.Material) {
  const g = new THREE.Group();
  if (kind === "colonne-ronde-cannelee") {
    // Popular: 250 cm high, 30 cm diameter shaft.
    const base = new THREE.Mesh(
      lathe([
        [0.001, 0], [0.24, 0], [0.24, 0.05], [0.2, 0.08], [0.21, 0.12],
        [0.17, 0.16], [0.155, 0.2],
      ]),
      mat,
    );
    const shaft = new THREE.Mesh(
      lathe([[0.15, 0.2], [0.145, 1.2], [0.135, 2.2]], 20),
      mat,
    );
    const capital = new THREE.Mesh(
      lathe([
        [0.135, 2.2], [0.16, 2.26], [0.15, 2.3], [0.19, 2.36],
        [0.21, 2.42], [0.21, 2.5], [0.001, 2.5],
      ]),
      mat,
    );
    g.add(base, shaft, capital);
    const echinus = new THREE.Mesh(
      lathe([[0.15, 2.3], [0.2, 2.36], [0.225, 2.44], [0.225, 2.5], [0.001, 2.5]]),
      mat,
    );
    g.add(echinus);
    for (const [y, r] of [[0.2, 0.165], [2.2, 0.15], [2.42, 0.215]] as const) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 12, 64), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      g.add(ring);
    }
  } else {
    // Urne classique: plan 70 cm bowl, 100 cm total, rebuilt to
    // match the plan render (2026-12-20).
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.46), mat);
    base1.position.y = 0.02;
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), mat);
    base2.position.y = 0.065;
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.36), mat);
    pedestal.position.y = 0.24;
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), mat);
    cap1.position.y = 0.41;
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.46), mat);
    cap2.position.y = 0.447;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.3), mat);
    foot.position.y = 0.482;
    const urn = new THREE.Mesh(
      lathe([
        [0.001, 0.5], [0.13, 0.5], [0.12, 0.53], [0.085, 0.6],
        [0.075, 0.66], [0.1, 0.69], [0.1, 0.715], [0.07, 0.73],
        [0.16, 0.76], [0.26, 0.82], [0.33, 0.9], [0.35, 0.95],
        [0.345, 0.99], [0.31, 1.0], [0.25, 0.93], [0.001, 0.88],
      ], 18),
      mat,
    );
    g.add(base1, base2, pedestal, cap1, cap2, foot, urn);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.018, 14, 72), mat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.975;
    g.add(rim);
    for (let k = 0; k < 28; k++) {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), mat);
      const a = (k / 28) * Math.PI * 2;
      egg.position.set(Math.cos(a) * 0.34, 0.945, Math.sin(a) * 0.34);
      egg.scale.y = 1.4;
      g.add(egg);
    }
    // Rosette panels on 4 pedestal sides.
    for (let i = 0; i < 4; i++) {
      const side = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.012), mat);
      frame.position.set(0, 0.24, 0.182);
      const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 32), mat);
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(0, 0.24, 0.19);
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), mat);
      center.position.set(0, 0.24, 0.205);
      side.add(frame, rosette, center);
      for (let k = 0; k < 18; k++) {
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), mat);
        const a = (k / 18) * Math.PI * 2;
        petal.position.set(Math.cos(a) * 0.058, 0.24 + Math.sin(a) * 0.058, 0.202);
        petal.scale.set(2.4, 0.65, 0.55);
        petal.rotation.z = a;
        side.add(petal);
      }
      side.rotation.y = (i / 4) * Math.PI * 2;
      g.add(side);
    }
  }
  return g;
}

export default function TextureObject3DViewer({
  kind,
}: {
  kind: TextureObjectKind;
}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f3efe9");
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 2.8);
    key.position.set(2, 3, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-3, 1, 2);
    scene.add(fill);

    const mat = new THREE.MeshStandardMaterial({
      color: STONE,
      roughness: 0.65,
      metalness: 0,
    });
    new THREE.TextureLoader().load(
      "/materiaux/travertin/travertin-classique.webp",
      (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3);
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.map = tex;
        mat.bumpMap = tex;
        mat.bumpScale = 1.4;
        mat.color = new THREE.Color("#e8dcc6");
        mat.needsUpdate = true;
      },
    );
    const obj = build(kind, mat);
    const box = new THREE.Box3().setFromObject(obj);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    obj.position.sub(center);
    obj.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    scene.add(obj);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.ShadowMaterial({ opacity: 0.18 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -size.y / 2 - 0.001;
    ground.receiveShadow = true;
    scene.add(ground);
    const radius = Math.max(size.x, size.y, size.z) / 2;
    camera.position.set(radius * 1.1, radius * 0.7, radius * 3.4);
    controls.minDistance = radius * 1.2;
    controls.maxDistance = radius * 8;

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let raf = 0;
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [kind]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
    />
  );
}

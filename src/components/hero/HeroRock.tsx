"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const STONES = [
  { name: "Noir Portoro", tex: "/materiaux/marbre/marbre-noir-portoro.webp" },
  { name: "Calacatta Gold", tex: "/materiaux/marbre/marbre-calacatta-gold.webp" },
  { name: "Azul Macaubas", tex: "/materiaux/marbre/marbre-azul-macaubas.webp" },
  { name: "Botticino", tex: "/materiaux/marbre/marbre-botticino.webp" },
  { name: "Galaxy", tex: "/materiaux/marbre/marbre-galaxy.webp" },
];

export default function HeroRock() {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{ next: (d: number) => void; replay: () => void } | null>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0.4, 7.2);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const key = new THREE.DirectionalLight(0xfff2e0, 3.2);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 1.1);
    rim.position.set(-6, 2, -4);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const loader = new THREE.TextureLoader();
    const textures = STONES.map((s) => {
      const t = loader.load(s.tex);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1.6, 1.6);
      return t;
    });

    const rock = new THREE.Group();
    scene.add(rock);
    let mat: THREE.MeshStandardMaterial | null = null;
    type Frag = { mesh: THREE.Mesh; home: THREE.Vector3; dir: THREE.Vector3; axis: THREE.Vector3; delay: number };
    const frags: Frag[] = [];
    let explodeStart = Infinity;
    let mouseX = 0, mouseY = 0, tiltX = 0, tiltY = 0;
    const onMouse = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse);
    // cycle: assemble -> hold (glow builds) -> explode -> swap -> assemble
    let phase: "in" | "hold" | "out" = "in";
    let phaseStart = performance.now();
    let pendingSwap: (() => void) | null = null;
    new GLTFLoader().load("/hero-rock/boulder_01_1k.gltf", (gltf) => {
      const model = gltf.scene;
      model.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const mesh = o as THREE.Mesh;
          const old = mesh.material as THREE.MeshStandardMaterial;
          mat = new THREE.MeshStandardMaterial({
            map: textures[0],
            normalMap: old.normalMap,
            normalScale: new THREE.Vector2(1.4, 1.4),
            roughness: 0.42,
            metalness: 0.0,
            side: THREE.DoubleSide,
          });
          mesh.material = mat;
        }
      });
      // Fragment the rock into pieces for the explosion/assembly animation
      model.updateMatrixWorld(true);
      model.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        const mesh = o as THREE.Mesh;
        const geo = (mesh.geometry as THREE.BufferGeometry).toNonIndexed();
        geo.applyMatrix4(mesh.matrixWorld);
        const posA = geo.attributes.position as THREE.BufferAttribute;
        const normA = geo.attributes.normal as THREE.BufferAttribute;
        const uvA = geo.attributes.uv as THREE.BufferAttribute;
        const triCount = posA.count / 3;
        const CLUSTERS = 140;
        // cluster seeds on a jittered grid over bounding box
        geo.computeBoundingBox();
        const bb = geo.boundingBox!;
        const seeds: THREE.Vector3[] = [];
        for (let i = 0; i < CLUSTERS; i++) {
          seeds.push(new THREE.Vector3(
            THREE.MathUtils.lerp(bb.min.x, bb.max.x, Math.random()),
            THREE.MathUtils.lerp(bb.min.y, bb.max.y, Math.random()),
            THREE.MathUtils.lerp(bb.min.z, bb.max.z, Math.random())
          ));
        }
        const buckets: number[][] = seeds.map(() => []);
        const c = new THREE.Vector3();
        for (let t = 0; t < triCount; t++) {
          c.set(0, 0, 0);
          for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(posA, t * 3 + k));
          c.divideScalar(3);
          let best = 0, bd = Infinity;
          for (let i = 0; i < CLUSTERS; i++) {
            const d = c.distanceToSquared(seeds[i]);
            if (d < bd) { bd = d; best = i; }
          }
          buckets[best].push(t);
        }
        const size = bb.getSize(new THREE.Vector3());
        const scale = 3.6 / Math.max(size.x, size.y, size.z);
        const center = bb.getCenter(new THREE.Vector3());
        buckets.forEach((tris, bi) => {
          if (!tris.length) return;
          const n = tris.length * 3;
          const total = n + tris.length * 9; // surface + solid core fill
          const pArr = new Float32Array(total * 3);
          const nArr = new Float32Array(total * 3);
          const uArr = new Float32Array(total * 2);
          // fragment centroid
          const fc = new THREE.Vector3();
          tris.forEach((t) => {
            for (let k = 0; k < 3; k++) fc.add(new THREE.Vector3().fromBufferAttribute(posA, t * 3 + k));
          });
          fc.divideScalar(n);
          let w = 0;
          tris.forEach((t) => {
            for (let k = 0; k < 3; k++) {
              const vi = t * 3 + k;
              pArr[w * 3] = (posA.getX(vi) - fc.x) * scale;
              pArr[w * 3 + 1] = (posA.getY(vi) - fc.y) * scale;
              pArr[w * 3 + 2] = (posA.getZ(vi) - fc.z) * scale;
              nArr[w * 3] = normA.getX(vi);
              nArr[w * 3 + 1] = normA.getY(vi);
              nArr[w * 3 + 2] = normA.getZ(vi);
              uArr[w * 2] = uvA ? uvA.getX(vi) : 0;
              uArr[w * 2 + 1] = uvA ? uvA.getY(vi) : 0;
              w++;
            }
          });
          // solid core: connect every surface triangle to an interior point
          const homePre = fc.clone().sub(center).multiplyScalar(scale);
          const core = homePre.clone().normalize().multiplyScalar(-0.55);
          tris.forEach((t, ti) => {
            const base = ti * 3;
            for (let e = 0; e < 3; e++) {
              const a = base + e;
              const b = base + ((e + 1) % 3);
              const tri = [a, b, -1];
              tri.forEach((vi) => {
                if (vi === -1) {
                  pArr[w * 3] = core.x; pArr[w * 3 + 1] = core.y; pArr[w * 3 + 2] = core.z;
                  nArr[w * 3] = 0; nArr[w * 3 + 1] = 1; nArr[w * 3 + 2] = 0;
                  uArr[w * 2] = 0.5; uArr[w * 2 + 1] = 0.5;
                } else {
                  pArr[w * 3] = pArr[vi * 3]; pArr[w * 3 + 1] = pArr[vi * 3 + 1]; pArr[w * 3 + 2] = pArr[vi * 3 + 2];
                  nArr[w * 3] = nArr[vi * 3]; nArr[w * 3 + 1] = nArr[vi * 3 + 1]; nArr[w * 3 + 2] = nArr[vi * 3 + 2];
                  uArr[w * 2] = uArr[vi * 2]; uArr[w * 2 + 1] = uArr[vi * 2 + 1];
                }
                w++;
              });
            }
          });
          const fg = new THREE.BufferGeometry();
          fg.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
          fg.setAttribute("normal", new THREE.BufferAttribute(nArr, 3));
          fg.setAttribute("uv", new THREE.BufferAttribute(uArr, 2));
          const fm = new THREE.Mesh(fg, mat!);

          const home = fc.clone().sub(center).multiplyScalar(scale);
          fm.position.copy(home);
          rock.add(fm);
          const dir = home.clone().normalize().add(new THREE.Vector3(
            (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7 + 0.25, (Math.random() - 0.5) * 0.7
          )).normalize();
          frags.push({
            mesh: fm,
            home,
            dir,
            axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
            delay: (bi % 20) / 20 * 0.45 + Math.random() * 0.15,
          });
        });
      });
      explodeStart = performance.now() + 300;
    });

    // Soft shadow
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 48),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.05;
    scene.add(shadow);

    // Dust particles
    const dustCount = 260;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 11;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xc9a86a, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    scene.add(dust);

    let current = 0;
    const go = (d: number) => {
      if (phase !== "hold") return;
      current = (current + d + STONES.length) % STONES.length;
      setIdx(current);
      pendingSwap = () => { if (mat) { mat.map = textures[current]; mat.needsUpdate = true; } };
      phase = "out";
      phaseStart = performance.now();
    };
    apiRef.current = { next: go, replay: () => { explodeStart = performance.now(); } };
    const auto = setInterval(() => go(1), 6500);

    const resize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      const now = performance.now();
      if (explodeStart !== Infinity && phase === "in" && phaseStart < explodeStart) phaseStart = explodeStart;
      const pt = (now - phaseStart) / 1000;
      let spreadAmt = 0;
      let glow = 0;
      if (phase === "in") {
        const k = THREE.MathUtils.clamp(pt / 2.4, 0, 1);
        spreadAmt = 1 - k;
        if (k >= 1) { phase = "hold"; phaseStart = now; }
      } else if (phase === "hold") {
        spreadAmt = 0;
        glow = THREE.MathUtils.clamp((pt - 3.4) / 1.6, 0, 1); // veins glow before explosion
      } else {
        const k = THREE.MathUtils.clamp(pt / 1.1, 0, 1);
        spreadAmt = k * k;
        glow = 1 - k;
        if (k >= 1) {
          pendingSwap?.();
          pendingSwap = null;
          phase = "in";
          phaseStart = now;
        }
      }
      for (const f of frags) {
        const local = THREE.MathUtils.clamp((1 - spreadAmt - f.delay * 0.55) / 0.45, 0, 1);
        const e = phase === "out" ? local : 1 - Math.pow(1 - local, 3);
        const spread = (1 - e) * 2.7;
        f.mesh.position.copy(f.home).addScaledVector(f.dir, spread);
        f.mesh.setRotationFromAxisAngle(f.axis, (1 - e) * 2.4);
      }
      if (mat) {
        mat.emissive.setRGB(glow * 0.55, glow * 0.28, glow * 0.05);
        mat.emissiveIntensity = glow * (0.75 + Math.sin(t * 14) * 0.25);
      }
      // parallax
      tiltX += (mouseY * 0.16 - tiltX) * 0.045;
      tiltY += (mouseX * 0.28 - tiltY) * 0.045;
      rock.rotation.x = tiltX;
      dust.rotation.y = t * 0.018;
      dust.position.y = Math.sin(t * 0.25) * 0.18;
      rock.rotation.y = t * 0.22 + tiltY;
      rock.position.y = Math.sin(t * 0.8) * 0.07;
      shadow.scale.setScalar(1 - Math.sin(t * 0.8) * 0.04);
      renderer.render(scene, camera);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(auto);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouse);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f7f5f1] pt-[var(--header-h)] text-neutral-900">


      <div className="relative flex flex-1 items-center justify-center">
        {/* back title */}
        <h1 className="pointer-events-none absolute z-0 text-center font-serif leading-[0.95]">
          <span className="block text-[11vw] italic md:text-[7.5vw]">La pierre naturelle</span>
          <span className="block text-[11vw] md:text-[7.5vw]">dans votre lecture</span>
        </h1>
        {/* rock */}
        <div ref={mountRef} onClick={() => apiRef.current?.replay()} className="absolute inset-0 z-10 cursor-pointer" title="Rejouer l'animation" />
        {/* front title second line overlap */}
        <h1 aria-hidden className="pointer-events-none absolute z-20 text-center font-serif leading-[0.95]">
          <span className="block text-[11vw] italic opacity-0 md:text-[7.5vw]">La pierre naturelle</span>
          <span className="block text-[11vw] md:text-[7.5vw]">dans votre lecture</span>
        </h1>

        <button onClick={() => apiRef.current?.next(-1)} aria-label="Précédent"
          className="absolute left-6 z-30 text-3xl text-neutral-500 transition hover:text-neutral-900 md:left-16">←</button>
        <button onClick={() => apiRef.current?.next(1)} aria-label="Suivant"
          className="absolute right-6 z-30 text-3xl text-neutral-500 transition hover:text-neutral-900 md:right-16">→</button>

        <div className="absolute bottom-[16%] z-30 flex flex-col items-center gap-3">
          <span key={idx} className="text-[11px] uppercase tracking-[0.35em] text-neutral-500">{STONES[idx].name}</span>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("mtc-open-collection"))}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
              e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
            }}
            className="lux-btn lux-cursor-bloom flex items-center justify-center !border-neutral-900/40 !text-neutral-900 transition-all duration-300 hover:!text-white focus:outline-none"
          >
            <span aria-hidden="true" className="lux-bloom" />
            Parcourir la collection
            <span aria-hidden="true" className="ml-2">→</span>
          </button>
        </div>
      </div>


    </div>
  );
}

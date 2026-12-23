"use client";

// Hero slabs intro v2 (2026-12-21): real three.js slabs with
// thickness, polished edges and moving light. Sequence: enter from
// frame edges -> stack behind first slab -> fan out from its sides
// -> navbar + button -> centre slab keeps switching.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const STONES = [
  { name: "Noir Portoro", img: "/materiaux/marbre/marbre-noir-portoro.webp" },
  { name: "Calacatta Gold", img: "/materiaux/marbre/marbre-calacatta-gold.webp" },
  { name: "Azul Macaubas", img: "/materiaux/marbre/marbre-azul-macaubas.webp" },
  { name: "Botticino", img: "/materiaux/marbre/marbre-botticino.webp" },
  { name: "Black Marquina", img: "/materiaux/marbre/marbre-black-marquina.webp" },
  { name: "Crema Marfil", img: "/materiaux/marbre/marbre-crema-marfil.webp" },
  { name: "Galaxy", img: "/materiaux/marbre/marbre-galaxy.webp" },
];

const ENTRIES = [
  [0, 4.5], [-5, 2.5], [5, 2.5], [-5, -2.5], [5, -2.5], [0, -4.5], [-5, 0],
] as const;

export default function HeroSlabs3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(0);
  const [centerName, setCenterName] = useState(STONES[0].name);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f6f3ee");
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.6, 11);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(3, 4, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffd9b0, 0.9);
    rim.position.set(-4, 2, -2);
    scene.add(rim);

    scene.fog = new THREE.Fog("#f6f3ee", 10, 20);
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 12;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: "#c9a86a", size: 0.02, transparent: true, opacity: 0.4 }),
    );
    scene.add(dust);
    const group = new THREE.Group();
    scene.add(group);

    const loader = new THREE.TextureLoader();
    const edgeMat = new THREE.MeshStandardMaterial({
      color: "#8a7f6e",
      roughness: 0.35,
      metalness: 0.05,
    });
    const slabs = STONES.map((stone, i) => {
      const tex = loader.load(stone.img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      const face = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.22,
        metalness: 0.05,
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 2.4, 0.11),
        [edgeMat, edgeMat, edgeMat, edgeMat, face, face],
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(ENTRIES[i][0], ENTRIES[i][1], -0.4);
      mesh.userData.index = i;
      group.add(mesh);
      return mesh;
    });

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: 0.35 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.65;
    ground.receiveShadow = true;
    scene.add(ground);

    let center = 0;
    let stage = 0; // 0 enter, 1 fan, 2 cycle
    const start = performance.now();
    const mouse = { x: 0, y: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove);

    const raycaster = new THREE.Raycaster();
    const onClick = (e: MouseEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(slabs)[0];
      if (hit) {
        center = hit.object.userData.index as number;
        setCenterName(STONES[center].name);
      }
    };
    renderer.domElement.addEventListener("click", onClick);

    const cycle = setInterval(() => {
      if (stage >= 2) {
        center = (center + 1) % STONES.length;
        setCenterName(STONES[center].name);
      }
    }, 3000);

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
      const t = (performance.now() - start) / 1000;
      if (t > 1.7 && stage === 0) {
        stage = 1;
        setPhase(1);
      }
      if (t > 2.7 && stage === 1) {
        stage = 2;
        setPhase(2);
      }
      slabs.forEach((mesh, i) => {
        const pos = (i - center + STONES.length) % STONES.length;
        const side = pos === 0 ? 0 : pos <= 3 ? pos : pos - STONES.length;
        let target: THREE.Vector3;
        let rotY = 0;
        if (stage === 0 && t < i * 0.14 + 0.01) {
          target = new THREE.Vector3(ENTRIES[i][0], ENTRIES[i][1], -0.4);
        } else if (stage === 0) {
          target = new THREE.Vector3(0, 0, -Math.abs(side) * 0.06 - (i === center ? 0 : 0.12));
        } else {
          target = new THREE.Vector3(
            side * 1.05,
            0,
            -Math.abs(side) * 0.55,
          );
          rotY = -side * 0.38;
        }
        mesh.position.lerp(target, 0.05);
        const spin = stage === 0 ? Math.sin(t * 2.2 + i) * 0.7 : 0;
        mesh.rotation.y += (rotY + spin - mesh.rotation.y) * 0.05;
        mesh.rotation.z += ((stage === 0 ? Math.sin(t * 1.7 + i * 2) * 0.08 : 0) - mesh.rotation.z) * 0.05;
        const s = pos === 0 ? 1.12 : 1 - Math.abs(side) * 0.05;
        mesh.scale.setScalar(mesh.scale.x + (s - mesh.scale.x) * 0.055);
      });
      const camZ = stage === 0 ? 11 : 7.4;
      camera.position.z += (camZ - camera.position.z) * 0.03;
      camera.position.y += ((stage === 0 ? 0.6 : 0.15) - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);
      dust.rotation.y = t * 0.02;
      group.rotation.y += (mouse.x * 0.22 - group.rotation.y) * 0.04;
      group.rotation.x += (-mouse.y * 0.1 - group.rotation.x) * 0.04;
      key.position.x = 3 + Math.sin(t * 0.6) * 1.6;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(cycle);
      ro.disconnect();
      window.removeEventListener("mousemove", onMove);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-[#f6f3ee]">
      <div ref={mountRef} className="absolute inset-0 cursor-pointer" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-8 py-5 text-[#1c1917] transition-all duration-1000"
        style={{
          opacity: phase === 2 ? 1 : 0,
          transform: phase === 2 ? "translateY(0)" : "translateY(-24px)",
        }}
      >
        <span className="text-lg font-semibold tracking-[0.3em]">MTC</span>
        <span className="hidden gap-8 text-xs uppercase tracking-[0.2em] md:flex">
          <span>Collection</span>
          <span>Configurateur 3D</span>
          <span>Projets</span>
          <span>Contact</span>
        </span>
        <span className="bg-[#c75306] px-4 py-2 text-xs uppercase tracking-[0.2em]">
          Catalogue
        </span>
      </div>
      <div
        className="absolute inset-x-0 bottom-[6svh] z-30 flex flex-col items-center gap-4 transition-all duration-1000"
        style={{
          opacity: phase === 2 ? 1 : 0,
          transform: phase === 2 ? "translateY(0)" : "translateY(24px)",
        }}
      >
        <p className="text-sm uppercase tracking-[0.35em] text-[#1c1917]/80">
          {centerName}
        </p>
        <button className="bg-[#c75306] px-8 py-3 text-sm uppercase tracking-[0.2em] text-white transition hover:bg-[#a84305]">
          Parcourir la collection
        </button>
      </div>
    </div>
  );
}

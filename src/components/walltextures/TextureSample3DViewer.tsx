"use client";

// Texture murale 3D sample (2026-12-19, user): Panneaux 3D relief
// estimated from the product photo (blurred luminance height map),
// Mosaïques as flat tile with slight grout relief. No AR.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Texture3DSample } from "@/data/texture3d";

export default function TextureSample3DViewer({
  sample,
}: {
  sample: Texture3DSample;
}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f3efe9");
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    // Zoomed out a little so the sample never fills the frame.
    camera.position.set(0.85, 0.55, 1.95);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 0.8;
    controls.maxDistance = 4;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2, 3, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5);
    fill.position.set(-3, 1, 2);
    scene.add(fill);

    const group = new THREE.Group();
    scene.add(group);

    const loader = new THREE.TextureLoader();
    loader.load(sample.height, (heightTex) => {
      loader.load(sample.image, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        const front = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(sample.aspect ?? 1, 2.6), 1, 220, 220),
          new THREE.MeshStandardMaterial({
            map: tex,
            displacementMap: heightTex,
            displacementScale: sample.relief,
            displacementBias: 0,
            bumpMap: heightTex,
            bumpScale: 1.2,
            roughness: 0.55,
            metalness: 0,
          }),
        );
        front.position.z = 0.03;
        group.add(front);
        const back = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(sample.aspect ?? 1, 2.6), 1, 0.06),
          new THREE.MeshStandardMaterial({ color: "#cfc6b8", roughness: 0.9 }),
        );
        group.add(back);
      });
    });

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
  }, [sample]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
    />
  );
}

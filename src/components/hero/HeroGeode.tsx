"use client";

/**
 * Geode hero (Design 3, approved preview geode-hero-preview.vercel.app/hero.html).
 * Real 3D geode, 6 stones cycling every 4s, full-marble matching sides,
 * split-tone background, giant outlined "MT" (left) behind the stone, title
 * overlapping the stone bottom, 2 buttons in the live hero button style.
 * Replaces HeroRock (kept in repo for revert).
 */
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

const BASE = "/hero-geode";
const STONES = [
  { file: "patagonia", roughness: 0.2, glow: 0, crystal: 1, zoom: 0.85, relief: 0.1, gain: 1, ox: 0, oy: 0 },
  { file: "onyx-vert", roughness: 0.15, glow: 1, crystal: 0, zoom: 0.9, relief: 0.06, gain: 1, ox: 0, oy: 0 },
  { file: "rosso-levanto", roughness: 0.28, glow: 0, crystal: 0, zoom: 0.55, relief: 0.02, gain: 1, ox: 0, oy: 0 },
  { file: "white-beauty", roughness: 0.2, glow: 0, crystal: 0, zoom: 0.6, relief: 0.05, gain: 1, ox: 0, oy: 0 },
  { file: "panda", roughness: 0.22, glow: 0, crystal: 0, zoom: 0.65, relief: 0.04, gain: 0.93, ox: -0.07, oy: -0.08 },
  { file: "black-cosmic", roughness: 0.16, glow: 0, crystal: 0, zoom: 0.7, relief: 0.07, gain: 1.15, ox: 0, oy: 0 },
];
const CYCLE_MS = 4000;
const FADE_MS = 1300;

export default function HeroGeode({ isActive = true }: { isActive?: boolean }) {
  const locale = useLocale();
  const fr = locale === "fr";
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(isActive);
  activeRef.current = isActive;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    let disposed = false;
    let raf = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    new RGBELoader().load(`${BASE}/studio.hdr`, (tex) => {
      if (disposed) return;
      scene.environment = pmrem.fromEquirectangular(tex).texture;
      tex.dispose();
    });

    const key = new THREE.DirectionalLight(0xfff4e0, 1.2);
    key.position.set(1.4, 4.6, 4.6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -2.2;
    key.shadow.camera.right = key.shadow.camera.top = 2.2;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 14;
    key.shadow.radius = 7;
    key.shadow.bias = -0.0004;
    scene.add(key);
    scene.add(new THREE.AmbientLight(0xfff6e8, 0.12));

    const backLight = new THREE.PointLight(0xffb45e, 0, 9, 1.6);
    backLight.position.set(0, 0.15, -1.7);
    scene.add(backLight);

    const sway = new THREE.Group();
    sway.position.y = 0.16;
    scene.add(sway);
    const orient = new THREE.Group();
    sway.add(orient);

    function coverTransform(texAspect: number) {
      let rx = 1 / texAspect, ry = 1;
      if (rx > 1) { ry = texAspect; rx = 1; }
      return {
        repeat: new THREE.Vector2(rx, ry),
        offset: new THREE.Vector2(0.5 - 0.5 * rx, 0.5 - 0.5 * ry),
      };
    }

    const uniforms: Record<string, { value: unknown }> = {
      uMapA: { value: null }, uMapB: { value: null },
      uRepeatA: { value: new THREE.Vector2(1, 1) }, uOffsetA: { value: new THREE.Vector2(0, 0) },
      uRepeatB: { value: new THREE.Vector2(1, 1) }, uOffsetB: { value: new THREE.Vector2(0, 0) },
      uMix: { value: 0 },
      uRoughA: { value: STONES[0].roughness }, uRoughB: { value: STONES[0].roughness },
      uGlow: { value: 0 },
      uNrmA: { value: null }, uNrmB: { value: null }, uRghA: { value: null }, uRghB: { value: null },
      uSideA: { value: 1 }, uSideB: { value: 1 },
      uCrystalA: { value: 1 }, uCrystalB: { value: 0 },
      uGlowA: { value: 0 }, uGlowB: { value: 0 },
      uReliefA: { value: 0.1 }, uReliefB: { value: 0.06 },
      uGainA: { value: 1 }, uGainB: { value: 1 },
      uSdf: { value: null },
      uPlaneN: { value: new THREE.Vector3(-0.06528373, 0.99482864, -0.0778075) },
      uPlaneC: { value: new THREE.Vector3(-14.06319861, 5.24682201, -1.9603594) },
    };

    let faceMat: THREE.MeshPhysicalMaterial | null = null;
    function buildFaceMaterial(origMat: THREE.MeshStandardMaterial) {
      const mat = new THREE.MeshPhysicalMaterial({
        map: origMat.map,
        normalMap: origMat.normalMap || null,
        roughnessMap: origMat.roughnessMap || null,
        roughness: 1.0,
        metalness: 0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 0.45,
        side: THREE.DoubleSide,
      });
      if (mat.map) mat.map.anisotropy = maxAniso;
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", `#include <common>
            attribute vec2 aPlanar;
            varying vec2 vPlanarUv;
            varying vec3 vObjPos;
            varying vec3 vObjNormal;
            varying vec3 vFlatNormal;`)
          .replace("#include <uv_vertex>", `#include <uv_vertex>
            vPlanarUv = aPlanar;
            vObjPos = position;
            vObjNormal = normal;
            vFlatNormal = normalize( normalMatrix * vec3(-0.06528373, 0.99482864, -0.07780750) );`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>
            varying vec2 vPlanarUv;
            varying vec3 vObjPos;
            varying vec3 vObjNormal;
            varying vec3 vFlatNormal;
            uniform sampler2D uMapA, uMapB, uNrmA, uNrmB, uRghA, uRghB;
            uniform sampler2D uSdf;
            uniform vec2 uRepeatA, uOffsetA, uRepeatB, uOffsetB;
            uniform float uMix, uRoughA, uRoughB, uGlow;
            uniform float uSideA, uSideB, uCrystalA, uCrystalB, uGlowA, uGlowB, uReliefA, uReliefB, uGainA, uGainB;
            uniform vec3 uPlaneN, uPlaneC;
            vec4 gTexel;
            float gMask;
            float gSide;
            float gRoughTex;
            vec3 gFaceNrm;
            vec3 triplanar( sampler2D tex, vec3 p, vec3 w, float scale ){
              vec3 cx = texture2D( tex, p.zy * scale + 0.5 ).rgb;
              vec3 cy = texture2D( tex, p.xz * scale + 0.5 ).rgb;
              vec3 cz = texture2D( tex, p.xy * scale + 0.5 ).rgb;
              return cx * w.x + cy * w.y + cz * w.z;
            }`)
          .replace("#include <map_fragment>", `
            vec4 atlasTexel = texture2D( map, vMapUv );
            vec2 uvA = vPlanarUv * uRepeatA + uOffsetA;
            vec2 uvB = vPlanarUv * uRepeatB + uOffsetB;
            vec3 viewDir = normalize( vViewPosition );
            vec4 preA = texture2D( uMapA, uvA );
            vec4 preB = texture2D( uMapB, uvB );
            float lumPre = dot( mix(preA.rgb, preB.rgb, uMix), vec3(0.2126,0.7152,0.0722) );
            vec2 pShift = vec2( viewDir.x, -viewDir.y ) * ( lumPre - 0.5 ) * 0.012;
            vec4 texA = texture2D( uMapA, uvA + pShift );
            vec4 texB = texture2D( uMapB, uvB + pShift );
            gTexel = mix( texA, texB, uMix );
            gRoughTex = mix( texture2D( uRghA, uvA ).r, texture2D( uRghB, uvB ).r, uMix );
            vec3 nA = texture2D( uNrmA, uvA ).rgb * 2.0 - 1.0;
            vec3 nB = texture2D( uNrmB, uvB ).rgb * 2.0 - 1.0;
            gFaceNrm = normalize( mix( nA, nB, uMix ) );
            float d = ( texture2D( uSdf, vPlanarUv ).r - 0.5 ) * 0.08;
            float planeDist = dot( vObjPos - uPlaneC, uPlaneN );
            float align = dot( normalize( vObjNormal ), uPlaneN );
            float gate = smoothstep( -1.8, -0.8, planeDist ) * smoothstep( 0.35, 0.70, align );
            gMask = smoothstep( -0.0016, 0.0016, d ) * gate;
            gSide = mix( uSideA, uSideB, uMix );
            vec3 uAxis = vec3(-0.99785373,-0.06548225,0.0);
            vec3 vAxis = vec3(-0.00509501,0.07764051,0.9969684);
            vec3 rel = vObjPos - uPlaneC;
            vec3 pCoord = vec3( dot(rel,uAxis), dot(rel,vAxis), dot(rel,uPlaneN) );
            vec3 nCoord = vec3( dot(vObjNormal,uAxis), dot(vObjNormal,vAxis), dot(vObjNormal,uPlaneN) );
            vec3 tw = pow( abs( normalize(nCoord) ), vec3(4.0) );
            tw /= ( tw.x + tw.y + tw.z );
            float triScaleA = uRepeatA.x / 30.0;
            float triScaleB = uRepeatB.x / 30.0;
            vec3 sideA = triplanar( uMapA, pCoord, tw, triScaleA );
            vec3 sideB = triplanar( uMapB, pCoord, tw, triScaleB );
            vec3 sideCol = mix( sideA * uGainA, sideB * uGainB, uMix ) * 0.94;
            vec3 shellCol = mix( atlasTexel.rgb, sideCol, gSide );
            float bevelHi = exp( -pow( ( d - 0.0075 ) / 0.0035, 2.0 ) );
            vec3 marbleCol = gTexel.rgb * mix( uGainA, uGainB, uMix ) + bevelHi * 0.05;
            diffuseColor.rgb = mix( shellCol, marbleCol, gMask );
            diffuseColor.a = 1.0;`)
          .replace("#include <roughnessmap_fragment>", `
            #include <roughnessmap_fragment>
            float faceRough = clamp( mix( uRoughA, uRoughB, uMix ) + ( gRoughTex - 0.5 ) * 0.22, 0.05, 0.6 );
            roughnessFactor = mix( roughnessFactor, 0.85, gSide * ( 1.0 - gMask ) );
            roughnessFactor = mix( roughnessFactor, faceRough, gMask );`)
          .replace("#include <normal_fragment_maps>", `
            #include <normal_fragment_maps>
            vec3 eyePos = - vViewPosition;
            vec3 q0 = dFdx( eyePos ); vec3 q1 = dFdy( eyePos );
            vec2 st0 = dFdx( vPlanarUv ); vec2 st1 = dFdy( vPlanarUv );
            vec3 N0 = normalize( vFlatNormal ) * faceDirection;
            vec3 q1p = cross( q1, N0 ); vec3 q0p = cross( N0, q0 );
            vec3 T0 = q1p * st0.x + q0p * st1.x;
            vec3 B0 = q1p * st0.y + q0p * st1.y;
            float det = max( dot( T0, T0 ), dot( B0, B0 ) );
            float invDet = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
            vec3 faceNormal = normalize( mat3( T0 * invDet, B0 * invDet, N0 ) * vec3( gFaceNrm.xy * mix( uReliefA, uReliefB, uMix ), gFaceNrm.z ) );
            normal = normalize( mix( normal, faceNormal, gMask ) );`)
          .replace("#include <clearcoat_normal_fragment_begin>", `
            #include <clearcoat_normal_fragment_begin>
            clearcoatNormal = normalize( mix( clearcoatNormal, vFlatNormal, gMask ) );`)
          .replace("#include <lights_physical_fragment>", `
            #include <lights_physical_fragment>
            material.clearcoat *= gMask;
            material.clearcoatRoughness = mix( 0.4, 0.05, gMask );`)
          .replace("#include <emissivemap_fragment>", `
            #include <emissivemap_fragment>
            float lum = dot( gTexel.rgb, vec3(0.2126,0.7152,0.0722) );
            float crystal = mix( uCrystalA, uCrystalB, uMix );
            float crystalGlow = smoothstep( 0.52, 0.85, lum ) * crystal;
            totalEmissiveRadiance += gTexel.rgb * vec3(1.0, 0.80, 0.58) * crystalGlow * 0.16 * gMask;
            totalEmissiveRadiance += gTexel.rgb * vec3(1.0, 0.72, 0.42) * uGlow * ( 0.18 + 0.30 * lum ) * gMask;`);
      };
      return mat;
    }

    const textures: THREE.Texture[] = [];
    const transforms: { repeat: THREE.Vector2; offset: THREE.Vector2 }[] = [];
    const reliefN: THREE.Texture[] = [];
    const reliefR: THREE.Texture[] = [];

    function frameCamera(aspectWH: number) {
      const fitH = 2.38;
      const fitW = 2 * aspectWH * 1.06;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const distH = fitH / 2 / Math.tan(vFov / 2);
      const distW = fitW / 2 / (Math.tan(vFov / 2) * camera.aspect);
      camera.position.set(0, 0.1, Math.max(distH, distW));
      camera.lookAt(0, 0.05, 0);
    }

    let current = 0;
    let next = 1;
    let fadeStart = -1;
    let cycleElapsed = 0;
    let lastTick = performance.now();
    const smooth = (t: number) => t * t * (3 - 2 * t);

    function setStonePair(a: number, b: number) {
      uniforms.uMapA.value = textures[a];
      uniforms.uMapB.value = textures[b];
      (uniforms.uRepeatA.value as THREE.Vector2).copy(transforms[a].repeat);
      (uniforms.uOffsetA.value as THREE.Vector2).copy(transforms[a].offset);
      (uniforms.uRepeatB.value as THREE.Vector2).copy(transforms[b].repeat);
      (uniforms.uOffsetB.value as THREE.Vector2).copy(transforms[b].offset);
      uniforms.uRoughA.value = STONES[a].roughness;
      uniforms.uRoughB.value = STONES[b].roughness;
      uniforms.uNrmA.value = reliefN[a];
      uniforms.uNrmB.value = reliefN[b];
      uniforms.uRghA.value = reliefR[a];
      uniforms.uRghB.value = reliefR[b];
      uniforms.uCrystalA.value = STONES[a].crystal;
      uniforms.uCrystalB.value = STONES[b].crystal;
      uniforms.uGlowA.value = STONES[a].glow;
      uniforms.uGlowB.value = STONES[b].glow;
      uniforms.uReliefA.value = STONES[a].relief;
      uniforms.uReliefB.value = STONES[b].relief;
      uniforms.uGainA.value = STONES[a].gain;
      uniforms.uGainB.value = STONES[b].gain;
    }

    const loaded = new Array(STONES.length).fill(false);
    async function loadStone(i: number) {
      if (loaded[i]) return;
      const texLoader = new THREE.TextureLoader();
      const [tex, nrm, rgh] = await Promise.all([
        texLoader.loadAsync(`${BASE}/textures/${STONES[i].file}.webp`),
        texLoader.loadAsync(`${BASE}/textures/${STONES[i].file}-normal.jpg`),
        texLoader.loadAsync(`${BASE}/textures/${STONES[i].file}-rough.jpg`),
      ]);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = false;
      tex.anisotropy = maxAniso;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      textures[i] = tex;
      const tf = coverTransform(tex.image.width / tex.image.height);
      tf.repeat.multiplyScalar(STONES[i].zoom);
      tf.offset.set(0.5 - 0.5 * tf.repeat.x + STONES[i].ox, 0.5 - 0.5 * tf.repeat.y + STONES[i].oy);
      transforms[i] = tf;
      for (const [arr, t] of [[reliefN, nrm], [reliefR, rgh]] as const) {
        t.colorSpace = THREE.NoColorSpace;
        t.flipY = false;
        t.anisotropy = maxAniso;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        arr[i] = t;
      }
      loaded[i] = true;
    }

    async function loadAll() {
      const texLoader = new THREE.TextureLoader();
      // First appearance needs only: GLB + SDF + first two stones (parallel).
      // Remaining stones stream in the background; cycle waits for `next`.
      const [sdf, gltf] = await Promise.all([
        texLoader.loadAsync(`${BASE}/face-sdf.png`),
        new GLTFLoader().loadAsync(`${BASE}/geode-smooth.glb`),
        loadStone(0),
        loadStone(1),
      ]);
      sdf.flipY = false;
      sdf.colorSpace = THREE.NoColorSpace;
      sdf.wrapS = sdf.wrapT = THREE.ClampToEdgeWrapping;
      uniforms.uSdf.value = sdf;
      if (disposed) return;
      const model = gltf.scene;
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        const planar = mesh.geometry.getAttribute("uv1");
        if (planar) mesh.geometry.setAttribute("aPlanar", planar);
        faceMat = buildFaceMaterial(mesh.material as THREE.MeshStandardMaterial);
        mesh.material = faceMat;
      });
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      model.position.sub(center);
      orient.rotation.z = -Math.PI / 2;
      orient.add(model);
      orient.scale.setScalar(2 / size.x);
      frameCamera(size.y / size.x);
      setStonePair(current, next);
      if (mountRef.current) mountRef.current.dataset.stone = STONES[current].file;
      cycleElapsed = 0;
      setReady(true);
      // background: rest of the stones
      for (let i = 2; i < STONES.length; i++) loadStone(i).catch(() => {});
    }

    // drag to rotate, auto-return
    let dragging = false, px = 0, py = 0;
    let dragYaw = 0, dragPitch = 0, targetYaw = 0, targetPitch = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true; px = e.clientX; py = e.clientY;
      container.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      targetYaw = THREE.MathUtils.clamp(targetYaw + (e.clientX - px) * 0.005, -0.65, 0.65);
      targetPitch = THREE.MathUtils.clamp(targetPitch + (e.clientY - py) * 0.004, -0.35, 0.35);
      px = e.clientX; py = e.clientY;
    };
    const onUp = () => { dragging = false; };
    container.addEventListener("pointerdown", onDown);
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerup", onUp);
    container.addEventListener("pointercancel", onUp);

    const onResize = () => {
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      frameCamera(0.94);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!activeRef.current || document.hidden) return;
      const t = clock.getElapsedTime();
      const now = performance.now();
      const dt = Math.min(1000, now - lastTick);
      lastTick = now;

      if (!dragging) { targetYaw *= 0.985; targetPitch *= 0.985; }
      dragYaw += (targetYaw - dragYaw) * 0.06;
      dragPitch += (targetPitch - dragPitch) * 0.06;
      const swayYaw = Math.sin(t * 0.42) * 0.21;
      // Base pose: stone looking up (-x) and to the left (-y), ~17° each;
      // sway/drag oscillate around it and auto-return to it.
      const BASE_YAW = -0.30;
      const BASE_PITCH = -0.28;
      sway.rotation.y = BASE_YAW + swayYaw * (1 - Math.min(1, Math.abs(dragYaw) * 2.2)) + dragYaw;
      sway.rotation.x = BASE_PITCH + Math.sin(t * 0.31) * 0.025 + dragPitch;

      if (faceMat) {
        cycleElapsed += dt;
        if (fadeStart < 0 && cycleElapsed >= CYCLE_MS && loaded[next]) fadeStart = now;
        let mix = 0;
        if (fadeStart >= 0) {
          const k = Math.min(1, (now - fadeStart) / FADE_MS);
          mix = smooth(k);
          if (k >= 1) {
            current = next;
            next = (current + 1) % STONES.length;
            fadeStart = -1;
            cycleElapsed = 0;
            mix = 0;
            setStonePair(current, next);
            if (mountRef.current) mountRef.current.dataset.stone = STONES[current].file;
          }
        }
        uniforms.uMix.value = mix;
        const glow = THREE.MathUtils.lerp(STONES[current].glow, STONES[next].glow, mix);
        uniforms.uGlow.value = glow;
        backLight.intensity = glow * 14;
      }
      renderer.render(scene, camera);
    };

    loadAll()
      .then(() => { if (!disposed) tick(); })
      .catch((err) => console.error("HeroGeode load error", err));

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerup", onUp);
      container.removeEventListener("pointercancel", onUp);
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const bloom = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const btnClass =
    "lux-btn lux-cursor-bloom flex items-center justify-center !border-neutral-900/40 !text-neutral-900 transition-all duration-300 hover:!text-white focus:outline-none";

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden pt-[var(--header-h)] text-[#241d16]"
      style={{ background: "linear-gradient(90deg,#e9dfcd 0 50%,#f7f2e9 50% 100%)" }}
    >
      {/* giant outlined background word */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-[1.5vw] top-[16dvh] z-0 select-none whitespace-nowrap font-serif leading-none max-md:top-[13dvh]"
        style={{
          fontSize: "min(30vw, 42dvh)",
          color: "transparent",
          WebkitTextStroke: "1.5px rgba(122,101,76,.62)",
        }}
      >
        MT
      </div>

      {/* stone */}
      <div
        ref={mountRef}
        className={`absolute left-0 right-0 top-[68px] z-[1] h-[57dvh] w-full cursor-grab touch-none transition-opacity duration-700 active:cursor-grabbing max-md:top-[54px] max-md:h-[43dvh] ${
          ready ? "opacity-100" : "opacity-0"
        }`}
        aria-label={fr ? "Pierre géode en 3D" : "3D geode stone"}
      />

      {/* copy + buttons */}
      <div className="pointer-events-none absolute left-1/2 top-[53.5dvh] z-[5] w-[min(1100px,96vw)] -translate-x-1/2 text-center max-md:top-[46.5dvh] max-md:w-[94vw]">
        <h1 className="font-serif font-medium leading-[0.99] text-[#1d1712] [font-size:min(6.1vw,10.8dvh)] max-md:leading-[1.06] max-md:[font-size:min(9.6vw,7.2dvh)]">
          {fr ? (
            <>
              La pierre,
              <br />
              <em className="font-normal italic text-[#a05f27]">sculptée</em> par la terre.
            </>
          ) : (
            <>
              Stone,
              <br />
              <em className="font-normal italic text-[#a05f27]">sculpted</em> by the earth.
            </>
          )}
        </h1>
        <div className="pointer-events-auto mt-6 flex flex-wrap justify-center gap-4 max-md:mt-[18px] max-md:flex-col max-md:items-center max-md:gap-2.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("mtc-open-collection"))}
            onMouseMove={bloom}
            className={btnClass}
          >
            <span aria-hidden className="lux-bloom" />
            {fr ? "Parcourir la collection" : "Browse the collection"}
            <span aria-hidden className="ml-2">→</span>
          </button>
          <button
            type="button"
            onClick={() => { window.location.hash = "configurateur"; }}
            onMouseMove={bloom}
            className={btnClass}
          >
            <span aria-hidden className="lux-bloom" />
            {fr ? "Configurateur 3D" : "3D Configurator"}
            <span aria-hidden className="ml-2">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

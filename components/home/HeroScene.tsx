"use client";
// three.js objects (materials, bones, camera, mixer) are mutated every frame on purpose.
/* eslint-disable react-hooks/immutability */

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { MotionValue } from "motion/react";
import type { HotspotId } from "@/components/home/content";

// The real-time hero: the character on a transparent canvas, framed by scroll progress p
// (0 full body, ~0.5 portrait, 1 brain). Loaded client-only by HeroStage.

const MODEL = "/hero/character.glb";
useGLTF.preload(MODEL, false, false);

// ---- Tunables ----
const FOV = 30;
// Each stage frames a box (centre, width x height in metres; yaw = camera orbit around it)
// into the free part of the viewport. The brain stage's centre follows the brain itself.
const BODY = { target: new THREE.Vector3(0, 0.86, 0), w: 1.1, h: 1.9, yaw: 0 };
const PORTRAIT = { target: new THREE.Vector3(0, 1.36, 0), w: 0.7, h: 0.78, yaw: 0 };
const BRAIN = { w: 0.36, h: 0.46, yaw: THREE.MathUtils.degToRad(68) };
// Scroll ranges of p: camera body -> portrait, portrait -> brain, and the fade of everything but the brain.
const TO_PORTRAIT = [0.3, 0.5] as const;
const TO_BRAIN = [0.6, 0.9] as const;
const FADE = [0.62, 0.8] as const;
const SHADOW_OUT = [0.2, 0.42] as const;
// Free part of the viewport, px. Wide screens (title beside him) frame below the pill nav and above
// the stage dots; narrow ones also stay below the title copy of the current stage (measured).
const WIDE = 1280;
const NAV_H = 80;
const DOTS_H = 88;
const SIDE = 16;
const GAP = 16;
// Eye and head follow.
const EYE_X = 0.018;
const EYE_Y = 0.004;
const HEAD_YAW = THREE.MathUtils.degToRad(8);
const HEAD_PITCH = THREE.MathUtils.degToRad(5);
const TAP_HOLD_MS = 2000;
// Hello wave.
const WAVE_DELAY_MS = 500;
const INTO_WAVE = 0.25;
const WAVE_TO_IDLE = 0.4;
// Hotspot region per link, and the stencil value the eye whites write for the irises.
const REGIONS: Record<HotspotId, string> = {
  try: "Brain_Frontal",
  performance: "Brain_Parietal",
  problem: "Brain_Temporal",
  about: "Brain_Occipital",
  contact: "Brain_Cerebellum",
};
const EYE_STENCIL = 1;
const HEAD_HALF_W = 0.2;
const MOUTH_Y = 1.32;
const CHIN_Y = 1.25;
const UNDER_EYES_Y = 1.4;
const BRAIN_GAP = 16;
const BRAIN_MIN_W = 280;
const BUBBLE_GAP = 14;
const BUBBLE_MIN_W = 200;
const TAIL_UP = 28;
const PAGE_X = 20;
// Phones: he stands left of centre at full size so the greeting bubble fits right of his head (part of his
// hello wave may leave the left screen edge); the portrait is lifted so the bubble can sit under his collar,
// above the stage dots.
const PORTRAIT_LIFT = 40;
// Wide screens: the About me title ends this far left of his head (at the portrait framing), at most this wide,
// at least this far from the page edge.
const TITLE_GAP = 56;
const TITLE_W = 384;
const TITLE_EDGE = 32;
// Phones (below Tailwind md) render at most 1.5 device pixels per CSS pixel, to lighten each frame; wider screens 2.
const SMALL = "(max-width: 767px)";
const SMALL_DPR = 1.5;
const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

// Fits a w x h box (yaw = orbit around it) into the free part of the viewport (insets in px).
function aim(cam: THREE.PerspectiveCamera, target: THREE.Vector3, w: number, h: number, yaw: number, W: number, H: number, top: number, right: number, bottom: number, left: number) {
  const dist = Math.max(h / 2 / (tan * ((H - top - bottom) / H)), w / 2 / (tan * (W / H) * ((W - left - right) / W)));
  cam.position.set(target.x + Math.sin(yaw) * dist, target.y, target.z + Math.cos(yaw) * dist);
  cam.lookAt(target);
  cam.setViewOffset(W, H, -(left - right) / 2, -(top - bottom) / 2, W, H);
  cam.updateMatrixWorld();
}

// Writes a style property only when its value changed, so a still scene does not touch the DOM every frame.
const written = new WeakMap<HTMLElement, Record<string, string>>();
const headRests = new WeakMap<THREE.Object3D, THREE.Matrix4>();
function put(el: HTMLElement, prop: string, value: string) {
  const last = written.get(el) ?? {};
  if (last[prop] === value) return;
  last[prop] = value;
  written.set(el, last);
  el.style.setProperty(prop, value);
}

type Props = {
  p: MotionValue<number>;
  reduce: boolean;
  hot: HotspotId | null;
  onHot: (id: HotspotId | null) => void;
  links: RefObject<Partial<Record<HotspotId, HTMLAnchorElement | null>>>;
  bubble: RefObject<HTMLDivElement | null>;
  onStageChange: (stage: number) => void;
  onReady: () => void;
  onFail: () => void;
};

export default function HeroScene(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  // (Client-only, so matchMedia is there on the first render.)
  const [small, setSmall] = useState(() => matchMedia(SMALL).matches);

  // Stop rendering once the hero has (all but a sliver of it) scrolled away.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.1), { threshold: [0, 0.1, 0.2] });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  // Follow resizes and rotation across the phone breakpoint.
  useEffect(() => {
    const mq = matchMedia(SMALL);
    const on = () => setSmall(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    // A soft glow behind him in dark mode keeps the dark suit off the dark page; centred on his framing (--hero-x).
    <div ref={ref} className="absolute inset-0 dark:bg-[radial-gradient(ellipse_35%_50%_at_var(--hero-x,50%)_55%,var(--glow),transparent)]">
      <Canvas
        flat
        dpr={[1, small ? SMALL_DPR : 2]}
        frameloop={inView ? "always" : "never"}
        gl={{ stencil: true, alpha: true, antialias: true }}
        camera={{ fov: FOV, near: 0.05, far: 50, position: [0, 0.86, 6] }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", props.onFail)}
      >
        <hemisphereLight args={["#ffffff", "#b8b2c4", 2.2]} />
        <directionalLight position={[1.5, 2.5, 3]} intensity={1.6} />
        <directionalLight position={[-2, 2, -3]} intensity={1.4} />
        <Character {...props} box={ref} />
      </Canvas>
    </div>
  );
}

const smooth = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const isBrain = (m: THREE.Material) => m.name.startsWith("Brain_");

function Character({ p, reduce, hot, onHot, links, bubble, onStageChange, onReady, box }: Props & { box: RefObject<HTMLDivElement | null> }) {
  const { scene, animations } = useGLTF(MODEL, false, false);
  const { camera, size } = useThree();

  const rig = useMemo(() => {
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      meshes.push(mesh);
      // Irises and highlights draw only where an eye white was drawn, on top of it.
      if (mat.name === "EyeWhite") {
        Object.assign(mat, { stencilWrite: true, stencilRef: EYE_STENCIL, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
        mesh.renderOrder = 1;
      } else if (mat.name === "Eye" || mat.name === "EyeHighlight") {
        Object.assign(mat, { stencilWrite: true, stencilRef: EYE_STENCIL, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp, depthTest: false });
        mesh.renderOrder = mat.name === "Eye" ? 2 : 3;
      }
      if (isBrain(mat)) Object.assign(mat, { emissive: mat.color.clone(), emissiveIntensity: 0 });
    });
    const get = (n: string) => scene.getObjectByName(n)!;
    const eyes = [get("Eye_L"), get("Eye_R")].map((o) => ({ o, rest: o.position.clone() }));
    const regions = Object.fromEntries(
      Object.entries(REGIONS).map(([id, n]) => {
        const m = get(n) as THREE.Mesh;
        m.geometry.computeBoundingBox();
        return [id, { mesh: m, centre: m.geometry.boundingBox!.getCenter(new THREE.Vector3()) }];
      }),
    ) as Record<HotspotId, { mesh: THREE.Mesh; centre: THREE.Vector3 }>;
    const fadeMats = [...new Set(meshes.map((m) => m.material as THREE.Material))].filter((m) => !isBrain(m));
    // Where the Head sits at rest (bind pose, as first loaded; the cached scene keeps its last pose on a remount),
    // to place the About me title from a pose that does not sway.
    if (!headRests.has(scene)) {
      get("Head").updateWorldMatrix(true, false);
      headRests.set(scene, get("Head").matrixWorld.clone());
    }
    const headRest = headRests.get(scene)!;
    return { head: get("head"), Head: get("Head"), headRest, brain: get("Brain"), eyes, regions, fadeMats };
  }, [scene]);

  // Animation: Idle loops; a one-off Wave says hello first unless reduced motion or already scrolled.
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene]);
  useEffect(() => {
    const clip = (n: string) => animations.find((a) => a.name === n)!;
    const idle = mixer.clipAction(clip("Idle")).play();
    mixer.timeScale = reduce ? 0 : 1;
    mixer.update(0);
    onReady();
    // data-anim is a test hook: which clip is playing.
    const mark = (anim: string) => box.current?.setAttribute("data-anim", anim);
    mark("idle");
    if (reduce || p.get() > 0.15) return () => void mixer.stopAllAction();
    const wave = mixer.clipAction(clip("Wave"));
    wave.setLoop(THREE.LoopOnce, 1);
    wave.clampWhenFinished = true;
    const timer = setTimeout(() => {
      wave.reset().play();
      idle.crossFadeTo(wave, INTO_WAVE, false);
      mark("wave");
    }, WAVE_DELAY_MS);
    const done = () => {
      idle.reset().play();
      wave.crossFadeTo(idle, WAVE_TO_IDLE, false);
      mark("idle");
    };
    mixer.addEventListener("finished", done);
    return () => {
      clearTimeout(timer);
      mixer.removeEventListener("finished", done);
      mixer.stopAllAction();
    };
  }, [mixer, animations, reduce, p, onReady, box]);

  // Pointer on the whole window (works over the title and nav); taps aim for a while then let go.
  const pointer = useRef({ x: NaN, y: NaN, touch: false, at: 0 });
  useEffect(() => {
    const on = (e: PointerEvent) => {
      const touch = e.pointerType !== "mouse";
      if (touch && e.type === "pointermove") return;
      pointer.current = { x: e.clientX, y: e.clientY, touch, at: performance.now() };
    };
    window.addEventListener("pointermove", on);
    window.addEventListener("pointerdown", on);
    return () => {
      window.removeEventListener("pointermove", on);
      window.removeEventListener("pointerdown", on);
    };
  }, []);

  // Where each stage's title copy ends, to keep narrow-screen framing below it (and the brain right of it).
  // On wide screens the About me title is placed here too: its text ends TITLE_GAP left of his head as framed
  // at the portrait (set once per size, so it holds still while the stages crossfade).
  const copy = useRef<{ bottom: number; right: number; left: number }[]>([]);
  useEffect(() => {
    const measure = () => {
      const top = box.current?.getBoundingClientRect();
      if (!top) return;
      const els = [...document.querySelectorAll<HTMLElement>("[data-hero-copy]")];
      const about = els[1];
      if (about && top.width >= WIDE) {
        const [W, H] = [top.width, top.height];
        const cam = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 50);
        aim(cam, PORTRAIT.target, PORTRAIT.w, PORTRAIT.h, PORTRAIT.yaw, W, H, NAV_H, SIDE, DOTS_H, SIDE);
        // Its text's extent (a line rarely fills the block).
        const text = () => {
          const range = document.createRange();
          const walk = document.createTreeWalker(about, NodeFilter.SHOW_TEXT);
          let [right, y0, y1] = [0, Infinity, 0];
          while (walk.nextNode()) {
            if (!walk.currentNode.textContent?.trim()) continue;
            range.selectNodeContents(walk.currentNode);
            for (const r of range.getClientRects()) [right, y0, y1] = [Math.max(right, r.right), Math.min(y0, r.top), Math.max(y1, r.bottom)];
          }
          return { right: right - about.getBoundingClientRect().left, top: y0 - top.top, bottom: y1 - top.top };
        };
        // His head's left edge on screen over the rows the text takes (else anywhere): its triangles' edges
        // clipped to those rows (low-poly: an edge can reach further left between rows than its ends).
        const { top: y0, bottom: y1 } = text();
        rig.Head.updateWorldMatrix(true, true);
        const rest = rig.headRest.clone().multiply(rig.Head.matrixWorld.clone().invert());
        const v = new THREE.Vector3();
        let [inRows, any] = [Infinity, Infinity];
        const edge = (ax: number, ay: number, bx: number, by: number) => {
          const at = (y: number) => ax + ((bx - ax) * (y - ay)) / (by - ay);
          for (const [x, y] of [[ax, ay], [bx, by]]) if (y >= y0 && y <= y1) inRows = Math.min(inRows, x);
          for (const y of [y0, y1]) if ((ay - y) * (by - y) < 0) inRows = Math.min(inRows, at(y));
        };
        rig.Head.traverse((o) => {
          const g = (o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry;
          if (!g) return;
          const pos = g.getAttribute("position");
          const xy: number[] = [];
          for (let i = 0; i < pos.count; i++) {
            const s = v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(rest).project(cam);
            xy.push(((s.x + 1) / 2) * W, ((1 - s.y) / 2) * H);
            any = Math.min(any, xy[2 * i]);
          }
          const n = g.index ? g.index.count : pos.count;
          const idx = (k: number) => 2 * (g.index ? g.index.getX(k) : k);
          for (let k = 0; k < n; k += 3) {
            const [p, q, r] = [idx(k), idx(k + 1), idx(k + 2)];
            for (const [a, b] of [[p, q], [q, r], [r, p]]) edge(xy[a], xy[a + 1], xy[b], xy[b + 1]);
          }
        });
        const head = Number.isFinite(inRows) ? inRows : any;
        about.style.setProperty("--title-w", `${Math.round(Math.min(TITLE_W, head - TITLE_GAP - TITLE_EDGE))}px`);
        about.style.setProperty("--title-x", `${Math.round(Math.max(TITLE_EDGE, head - TITLE_GAP - text().right))}px`);
      } else if (about) {
        about.style.removeProperty("--title-w");
        about.style.removeProperty("--title-x");
      }
      copy.current = els.map((el) => {
        const kids = [...el.children].map((c) => c.getBoundingClientRect()).filter((r) => r.height > 0);
        const r = el.getBoundingClientRect();
        return { bottom: Math.max(...kids.map((r) => r.bottom)) - top.top, right: r.right - top.left, left: r.left - top.left };
      });
    };
    measure();
    document.fonts.ready.then(measure);
    // ...and again when a block reflows (a web font arriving late changes its line breaks).
    const ro = new ResizeObserver(measure);
    document.querySelectorAll("[data-hero-copy]").forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [size.width, size.height, box, rig]);

  const shadow = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  const shadowMat = useRef<THREE.MeshBasicMaterial>(null);

  const t = useMemo(
    () => ({ base: rig.head.quaternion.clone(), target: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), pq: new THREE.Quaternion(), e: new THREE.Euler(), box: new THREE.Box3(), look: { x: 0, y: 0 } }),
    [rig],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const v = p.get();
    const cam = camera as THREE.PerspectiveCamera;
    const { width: W, height: H } = size;
    const a = smooth(...TO_PORTRAIT, v);
    const b = smooth(...TO_BRAIN, v);
    const fade = smooth(...FADE, v);

    // Pose: animation first, then the head turn layered on top of it. The mixer skips writing values
    // that did not change, so the un-turned pose is put back first or the turn would accumulate.
    rig.head.quaternion.copy(t.base);
    mixer.update(dt);
    t.base.copy(rig.head.quaternion);

    // Look target: pointer relative to his eyes on screen, -1..1; eases home after a tap or with none.
    const ptr = pointer.current;
    const eyesAt = rig.Head.localToWorld(t.v.set(0, 1.43, 0.157)).project(cam);
    const has = !Number.isNaN(ptr.x) && !(ptr.touch && performance.now() - ptr.at > TAP_HOLD_MS);
    const lx = has ? THREE.MathUtils.clamp((ptr.x / W) * 2 - 1 - eyesAt.x, -1, 1) * (1 - fade) : 0;
    const ly = has ? THREE.MathUtils.clamp(1 - (ptr.y / H) * 2 - eyesAt.y, -1, 1) * (1 - fade) : 0;
    t.look.x = THREE.MathUtils.damp(t.look.x, lx, 6, dt);
    t.look.y = THREE.MathUtils.damp(t.look.y, ly, 6, dt);
    for (const eye of rig.eyes) eye.o.position.set(eye.rest.x + t.look.x * EYE_X, eye.rest.y + t.look.y * EYE_Y, eye.rest.z);
    // World-space turn R applied to the bone's local rotation: L' = (P^-1 R P) L, P = parent world rotation.
    t.q.setFromEuler(t.e.set(-t.look.y * HEAD_PITCH, t.look.x * HEAD_YAW, 0, "YXZ"));
    rig.head.parent!.getWorldQuaternion(t.pq);
    rig.head.quaternion.premultiply(t.pq.clone().invert().multiply(t.q).multiply(t.pq));
    scene.updateMatrixWorld();

    // Fade everything but the brain.
    for (const m of rig.fadeMats) {
      const transparent = fade > 0;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.depthWrite = !transparent;
        m.needsUpdate = true;
      }
      m.opacity = 1 - fade;
      m.visible = fade < 0.999;
    }
    if (shadowMat.current) shadowMat.current.opacity = 1 - smooth(...SHADOW_OUT, v);
    for (const [id, r] of Object.entries(rig.regions)) {
      const mat = r.mesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, hot === id ? 0.35 : 0, 10, dt);
    }

    // Camera: blend the stage boxes and free areas, then fit the box into the free area.
    const wide = W >= WIDE;
    const c = copy.current;
    const free = (stage: number) => ({
      top: wide ? NAV_H : Math.max(NAV_H, (c[stage]?.bottom ?? c[0]?.bottom ?? 0) + GAP),
      left: wide && stage === 2 && c[2] ? c[2].right + GAP : SIDE,
    });
    const f0 = free(0), f1 = free(1), f2 = free(2);
    // Narrow screens (body): at full size, his centre as far right as leaves a bubble of BUBBLE_MIN_W right of
    // his head (on phones that is left of the middle).
    const fit = Math.min((H - f0.top - DOTS_H) / BODY.h, (W - 2 * SIDE) / BODY.w);
    const room = W - SIDE - BUBBLE_GAP - BUBBLE_MIN_W - 2;
    const shift = wide ? 0 : Math.max(0, W / 2 - (room - HEAD_HALF_W * fit));
    const lift = shift > 0 ? PORTRAIT_LIFT : 0;
    // Wide screens (brain): right of the title, in a box no wider than the brain's at full height and with a
    // right margin at least the title's left one (the group stays in the page's content width).
    const r2 = wide && c[2] ? Math.max(c[2].left, W - f2.left - (BRAIN.w / BRAIN.h) * (H - NAV_H - DOTS_H)) : SIDE;
    const lerp3 = (x: number, y: number, z: number) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(x, y, a), z, b);
    const top = lerp3(f0.top, f1.top - lift, f2.top);
    const left = lerp3(f0.left - shift, f1.left, f2.left);
    const right = lerp3(SIDE + shift, SIDE, r2);
    const bottom = lerp3(DOTS_H, DOTS_H + lift, DOTS_H);
    const brainAt = rig.brain.getWorldPosition(t.v);
    t.target.lerpVectors(BODY.target, PORTRAIT.target, a).lerp(brainAt, b);
    aim(cam, t.target, lerp3(BODY.w, PORTRAIT.w, BRAIN.w), lerp3(BODY.h, PORTRAIT.h, BRAIN.h), lerp3(BODY.yaw, PORTRAIT.yaw, BRAIN.yaw), W, H, top, right, bottom, left);
    if (box.current) put(box.current, "--hero-x", `${Math.round((left + W - right) / 2)}px`);

    // Hotspots: centred on their regions' screen positions, pushed apart, kept on screen.
    let spots: { x: number; y: number; w: number; h: number }[] = [];
    if (v > 0.8) {
      const items = (Object.keys(rig.regions) as HotspotId[]).flatMap((id) => {
        const el = links.current[id];
        if (!el) return [];
        const r = rig.regions[id];
        const s = r.mesh.localToWorld(t.v.copy(r.centre)).project(cam);
        return [{ el, x: ((s.x + 1) / 2) * W, y: ((1 - s.y) / 2) * H, w: el.offsetWidth, h: el.offsetHeight }];
      });
      items.sort((m, n) => m.y - n.y);
      items.forEach((m, i) => {
        m.x = THREE.MathUtils.clamp(m.x, m.w / 2 + 8, W - m.w / 2 - 8);
        for (const n of items.slice(0, i)) {
          if (Math.abs(m.x - n.x) < (m.w + n.w) / 2 + 4 && m.y - n.y < (m.h + n.h) / 2 + 4) m.y = n.y + (m.h + n.h) / 2 + 4;
        }
      });
      for (const m of items) {
        put(m.el, "transform", `translate(${Math.round(m.x)}px, ${Math.round(m.y)}px)`);
        put(m.el, "visibility", "visible");
      }
      spots = items;
    }

    const el = bubble.current;
    if (el && (v < FADE[1] || v > 0.8)) {
      const clamp = THREE.MathUtils.clamp;
      const toPx = (s: THREE.Vector3) => [((s.x + 1) / 2) * W, ((1 - s.y) / 2) * H];
      const px = (x: number, y: number) => toPx(rig.Head.localToWorld(t.v.set(x, y, 0)).project(cam));
      const cs = c[v < 0.3 ? 0 : v < 0.62 ? 1 : 2] ?? c[0];
      const minTop = wide ? NAV_H : Math.max(NAV_H, (cs?.bottom ?? 0) + GAP);
      const maxTop = H - DOTS_H;
      let side: string, x: number, y: number, tail: number;
      if (v < FADE[1]) {
        const [rx, my] = px(HEAD_HALF_W, MOUTH_Y);
        const [lx] = px(-HEAD_HALF_W, MOUTH_Y);
        const roomR = W - SIDE - rx - BUBBLE_GAP;
        const roomL = lx - BUBBLE_GAP - (wide && cs ? cs.right + GAP : SIDE);
        side = Math.max(roomR, roomL) < BUBBLE_MIN_W ? "below" : roomR >= roomL ? "right" : "left";
        const maxW = `${Math.floor(side === "right" ? roomR : side === "left" ? roomL : W - 2 * SIDE)}px`;
        if (el.style.maxWidth !== maxW) el.style.maxWidth = maxW;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (side === "below") {
          const [cx, cy] = px(0, CHIN_Y);
          x = clamp(cx - w * 0.3, SIDE, W - SIDE - w);
          // Pinned just above the stage dots, tail up at his chin.
          y = Math.max(maxTop - h, px(0, UNDER_EYES_Y)[1]);
          tail = clamp(cx - x, 24, w - 24);
        } else {
          x = side === "right" ? rx + BUBBLE_GAP : lx - BUBBLE_GAP - w;
          y = clamp(my - h + TAIL_UP, minTop, maxTop - h);
          tail = clamp(my - y, 20, h - 20);
        }
      } else {
        // The brain's screen bounds (its box's corners), grown by its hotspots.
        t.box.setFromObject(rig.brain);
        let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
        for (let i = 0; i < 8; i++) {
          const [sx, sy] = toPx(t.v.set(i & 1 ? t.box.max.x : t.box.min.x, i & 2 ? t.box.max.y : t.box.min.y, i & 4 ? t.box.max.z : t.box.min.z).project(cam));
          [x0, y0, x1, y1] = [Math.min(x0, sx), Math.min(y0, sy), Math.max(x1, sx), Math.max(y1, sy)];
        }
        const by = (y0 + y1) / 2;
        const bx = (x0 + x1) / 2;
        // Its hotspots' top and bottom, which the bubble must clear (the box only roughly bounds the brain).
        let [s0, s1] = spots.length ? [Infinity, -Infinity] : [y0, y1];
        for (const s of spots) [x0, s0, s1] = [Math.min(x0, s.x - s.w / 2), Math.min(s0, s.y - s.h / 2), Math.max(s1, s.y + s.h / 2)];
        let maxW: number;
        let below = false;
        if (wide) {
          // Just left of the brain, tail at it; where the title leaves too little room, below the title.
          maxW = x0 - BRAIN_GAP - (cs ? cs.right + GAP : SIDE);
          below = maxW < BRAIN_MIN_W;
          if (below) maxW = x0 - BRAIN_GAP - SIDE;
        } else maxW = W - 2 * PAGE_X;
        if (el.style.maxWidth !== `${Math.floor(maxW)}px`) el.style.maxWidth = `${Math.floor(maxW)}px`;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (wide) {
          x = x0 - BRAIN_GAP - w;
          y = clamp(by - h * 0.6, below && cs ? cs.bottom + GAP : minTop, maxTop - h);
          side = "left";
          tail = clamp(by - y, 28, h - 28);
        } else {
          // Above the brain (clear of its hotspots, as close as the title allows), else below; else as close as
          // it gets, no tail.
          x = PAGE_X;
          const above = s0 - BUBBLE_GAP - h;
          const under = s1 + BUBBLE_GAP;
          side = above >= minTop ? "above" : under + h <= maxTop ? "below" : "none";
          y = side === "above" ? clamp(y0 - BUBBLE_GAP - h, minTop, above) : side === "below" ? clamp(y1 + BUBBLE_GAP, under, maxTop - h) : clamp(above, minTop, maxTop - h);
          tail = clamp(bx - x, 24, w - 24);
        }
      }
      if (el.dataset.side !== side) el.dataset.side = side;
      put(el, "transform", `translate(${Math.round(x)}px, ${Math.round(y)}px)`);
      put(el, "--tail", `${Math.round(tail)}px`);
    }
  });

  // Clicks: body -> portrait, head -> brain, brain region -> its section.
  const stageAt = () => (p.get() < 0.35 ? 0 : p.get() < 0.6 ? 1 : 2);
  const regionOf = (o: THREE.Object3D) => (Object.keys(rig.regions) as HotspotId[]).find((id) => rig.regions[id].mesh === o) ?? null;
  const target = (e: ThreeEvent<PointerEvent | MouseEvent>): { stage?: number; id?: HotspotId } | null => {
    e.stopPropagation();
    const o = e.intersections.find((i) => {
      const m = (i.object as THREE.Mesh).material as THREE.Material;
      return m.visible && m.opacity > 0.3;
    })?.object;
    if (!o) return null;
    const stage = stageAt();
    if (stage === 0) return { stage: 1 };
    let head = false;
    o.traverseAncestors((x) => (head ||= x === rig.Head));
    if (stage === 1) return head ? { stage: 2 } : null;
    const id = regionOf(o);
    return id ? { id } : null;
  };
  const sceneHot = useRef<HotspotId | null>(null);
  const cursor = (on: boolean) => {
    if (box.current) box.current.style.cursor = on ? "pointer" : "";
  };

  return (
    <>
      <primitive
        object={scene}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          const hit = target(e);
          cursor(!!hit);
          const id = hit?.id ?? null;
          if (id !== sceneHot.current) onHot((sceneHot.current = id));
        }}
        onPointerOut={() => {
          cursor(false);
          // Only clear a highlight the scene set (the pointer may have moved onto that region's hotspot).
          if (sceneHot.current) onHot((sceneHot.current = null));
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          const hit = target(e);
          if (hit?.stage) onStageChange(hit.stage);
          else if (hit?.id) links.current[hit.id]?.click();
        }}
      />
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} renderOrder={-1}>
        <planeGeometry args={[1.1, 0.7]} />
        <meshBasicMaterial ref={shadowMat} map={shadow} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

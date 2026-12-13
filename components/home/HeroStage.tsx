"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";
import { hotspots, stageDots, type HotspotId } from "@/components/home/content";
import SpeechBubble from "@/components/home/SpeechBubble";

// Full-bleed hero stage: the scene runs along one progress value (0 body, 0.5 portrait, 1 brain),
// with brain-region hotspots and stage dots. A real-time 3D scene (three.js, loaded client-only),
// or still renders where WebGL is missing or lost.

const HeroScene = dynamic(() => import("@/components/home/HeroScene"), { ssr: false });
let webglOk: boolean | undefined;
const hasWebGL = () => (webglOk ??= !!document.createElement("canvas").getContext("webgl2"));
const subscribeNever = () => () => {};

const stages = Object.values(stageDots);
const stageLabels = [
  "Low-poly cartoon man in a dark suit and striped tie, standing, full body",
  "Head and shoulders of the cartoon man, looking ahead",
  "The cartoon man's pink low-poly brain, shown on its own",
];
const GREY = "#ceced4";
const XRAY_GREY = "#bdbdbd";

// Start talking as he waves
const TALK_DELAY_MS = 500;

// Where the scene sits, centred: below the title on phones and tablets, between equal side
// gutters (room for the title) on wide screens; above the stage dots everywhere.
const scene =
  "absolute inset-x-2 top-64 bottom-24 [container-type:size] sm:top-100 xl:inset-x-108 xl:top-24 xl:bottom-20";
// A 4:5 box, as large as the scene allows; the hotspots are placed in the same box.
const layer = "absolute inset-0 m-auto h-[min(100cqh,125cqw)] w-[min(100cqw,80cqh)] will-change-transform";

type Props = {
  /** Drives the scene directly (scroll-linked). */
  progress?: MotionValue<number>;
  /** Controlled stage when no progress is given. */
  stage?: number;
  /** Called by the stage dots. */
  onStageChange: (stage: number) => void;
  /** Where each brain region leads: "#id" scrolls, a path navigates. */
  hotspotLinks: Partial<Record<HotspotId, string>>;
  className?: string;
};

export default function HeroStage({ progress, stage = 0, onStageChange, hotspotLinks, className }: Props) {
  const reduce = useReducedMotion();
  const local = useMotionValue(stage / 2);
  const p = progress ?? local;

  useEffect(() => {
    if (progress) return;
    const controls = animate(local, stage / 2, reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [progress, local, stage, reduce]);

  const [shown, setShown] = useState(stage);
  const [hotspotsLive, setHotspotsLive] = useState(stage === 2);
  // The speech bubble's stage: none from when his head starts to fade (HeroScene's FADE) until the hotspots
  // are all but fully shown (hotspotOpacity > 0.95), so the brain fact comes and goes with them.
  const [said, setSaid] = useState<"body" | "portrait" | "brain" | null>((["body", "portrait", "brain"] as const)[stage]);
  useMotionValueEvent(p, "change", (v) => {
    setShown(v < 0.3 ? 0 : v < 0.86 ? 1 : 2);
    setHotspotsLive(v > 0.95);
    setSaid(v < 0.3 ? "body" : v < 0.62 ? "portrait" : v > 0.995 ? "brain" : null);
  });

  const bg = useTransform(p, [0.56, 0.68, 0.8, 0.92], [GREY, XRAY_GREY, XRAY_GREY, GREY]);
  const hotspotOpacity = useTransform(p, [0.9, 1], [0, 1]);
  const links = hotspots.filter((h) => hotspotLinks[h.id]);

  // null until hydrated (server render): show the placeholder, not the stills.
  const webgl = useSyncExternalStore(subscribeNever, hasWebGL, () => null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [hot, setHot] = useState<HotspotId | null>(null);
  const linkEls = useRef<Partial<Record<HotspotId, HTMLAnchorElement | null>>>({});
  const bubbleEl = useRef<HTMLDivElement>(null);
  const [talking, setTalking] = useState(false);
  const stills = webgl === false || failed;
  const say = stills || talking ? said : null;
  const onReady = useCallback(() => {
    setReady(true);
    setTimeout(() => setTalking(true), TALK_DELAY_MS);
  }, []);
  const onFail = useCallback(() => setFailed(true), []);

  return (
    <div
      data-stage={["body", "portrait", "brain"][shown]}
      data-scene={stills ? "stills" : ready ? "ready" : "loading"}
      className={cn("relative isolate overflow-hidden", className)}
    >
      {stills ? (
        // The renders' baked grey stage is masked out towards the edges and the bottom, dimmed in dark mode,
        // with a page-coloured scrim from the top-left so the overlaid title reads.
        <motion.div
          role="img"
          aria-label={stageLabels[shown]}
          style={{ backgroundColor: bg }}
          className="absolute inset-0 [mask-composite:intersect] [mask-image:linear-gradient(to_top,transparent,black_15%),radial-gradient(ellipse_60%_65%_at_50%_50%,black_50%,transparent)]"
        >
          <div className={scene}>
            <StillScene p={p} />
          </div>
          <div className="absolute inset-0 hidden bg-[radial-gradient(ellipse_60%_65%_at_50%_50%,rgb(20_15_40/0.5)_30%,rgb(20_15_40/0.85))] dark:block" />
          <div className="absolute inset-0 bg-linear-to-b from-background/85 from-15% to-transparent to-45% xl:bg-radial-[ellipse_45%_80%_at_0%_0%] xl:from-0% xl:to-100%" />
        </motion.div>
      ) : (
        // (HeroScene draws a dark-mode glow behind him; nothing sits in front.)
        <div role="img" aria-label={stageLabels[shown]} className="absolute inset-0">
          {!ready && (
            <div aria-hidden className="absolute inset-x-0 top-[42%] bottom-24 flex animate-pulse flex-col items-center gap-[2%] xl:top-28">
              <div className="aspect-square h-[12%] rounded-full bg-foreground/10" />
              <div className="aspect-[1/2.8] h-[80%] rounded-t-[40%] rounded-b-lg bg-foreground/10" />
            </div>
          )}
          {webgl && (
            <HeroScene
              p={p}
              reduce={!!reduce}
              hot={hot}
              onHot={setHot}
              links={linkEls}
              bubble={bubbleEl}
              onStageChange={onStageChange}
              onReady={onReady}
              onFail={onFail}
            />
          )}
        </div>
      )}

      {stills ? (
        <div className={scene}>
          <div className={layer}>
            {/* Centred below his chin (body, portrait) or above the brain, tail at it. */}
            <SpeechBubble
              say={say}
              reduce={!!reduce}
              side={say === "brain" ? "above" : "below"}
              className={cn(
                "left-1/2 max-w-[calc(100%-1.5rem)] -translate-x-1/2 [--tail:50%]",
                say === "body" ? "top-[31%]" : say === "portrait" ? "top-[80%]" : "bottom-[76%]",
              )}
            />
          </div>
        </div>
      ) : (
        // The scene moves it with a transform from the top-left.
        <SpeechBubble ref={bubbleEl} say={say} reduce={!!reduce} className="top-0 left-0" />
      )}

      <motion.div
        style={{ opacity: hotspotOpacity }}
        inert={!hotspotsLive}
        className={stills ? scene : "pointer-events-none absolute inset-0"}
      >
        <nav aria-label="Brain regions" className={stills ? layer : "absolute inset-0"}>
          {links.map((h) => (
            <Link
              key={h.id}
              ref={(el) => {
                linkEls.current[h.id] = el;
              }}
              href={hotspotLinks[h.id]!}
              style={stills ? { left: `${h.x}%`, top: `${h.y}%` } : undefined}
              data-hot={hot === h.id || undefined}
              onPointerEnter={() => setHot(h.id)}
              onPointerLeave={() => setHot(null)}
              // In 3D the scene places them with a transform from the top-left (and makes them visible) per frame;
              // hidden until it first has.
              className={cn(
                "group pointer-events-auto absolute flex h-10 -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-background/90 py-1 pr-3.5 pl-2.5 text-sm font-medium whitespace-nowrap text-foreground shadow-md shadow-black/15 transition-[background-color,translate] hover:-translate-y-[calc(50%+2px)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-hot:bg-background data-hot:ring-2 data-hot:ring-accent",
                !stills && "invisible top-0 left-0",
              )}
            >
              <span aria-hidden className="size-2.5 rounded-full bg-accent ring-4 ring-accent/30" />
              {h.label}
            </Link>
          ))}
        </nav>
      </motion.div>

      <div className="absolute inset-x-0 bottom-5 flex justify-center">
        <div role="group" aria-label="Scene stage" className="flex rounded-full bg-background/85 p-1 shadow-sm backdrop-blur">
          {stages.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={shown === i}
              onClick={() => onStageChange(i)}
              className="flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-foreground aria-pressed:text-background"
            >
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Fallback where WebGL is missing or lost: still renders cross-fading body -> portrait -> x-ray -> brain.
function StillScene({ p }: { p: MotionValue<number> }) {
  const body = { opacity: useTransform(p, [0.22, 0.36], [1, 0]), scale: useTransform(p, [0, 0.36], [1, 1.9]) };
  const portrait = {
    opacity: useTransform(p, [0.22, 0.36, 0.56, 0.68], [0, 1, 1, 0]),
    scale: useTransform(p, [0.22, 0.36, 0.68], [0.8, 1, 1.06]),
  };
  const xray = { opacity: useTransform(p, [0.56, 0.68, 0.8, 0.92], [0, 1, 1, 0]), scale: useTransform(p, [0.68, 0.92], [1, 1.5]) };
  const brain = { opacity: useTransform(p, [0.8, 0.92], [0, 1]), scale: useTransform(p, [0.8, 1], [0.7, 1]) };
  const sizes = "(min-width: 1280px) 40vw, 100vw";
  return (
    <>
      <motion.div style={body} className={cn(layer, "origin-[50%_22%]")}>
        <Image src="/hero/stage-body.webp" alt="" fill sizes={sizes} loading="eager" className="object-contain" />
      </motion.div>
      <motion.div style={portrait} className={layer}>
        <Image src="/hero/stage-portrait.webp" alt="" fill sizes={sizes} className="object-contain" />
      </motion.div>
      <motion.div style={xray} className={cn(layer, "origin-[45%_42%]")}>
        <Image src="/hero/stage-xray.webp" alt="" fill sizes={sizes} className="object-contain" />
      </motion.div>
      <motion.div style={brain} className={layer}>
        <Image src="/hero/stage-brain.webp" alt="" fill sizes={sizes} className="object-contain" />
      </motion.div>
    </>
  );
}

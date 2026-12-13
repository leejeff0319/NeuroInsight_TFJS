"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowDownIcon } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import Footer from "@/components/Footer";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import TensorFlowJS from "@/components/TensorFlowJS";
import Contact from "@/components/Contact";
import { ConfusionMatrix, TrainingCurves } from "@/components/ResultFigures";
import { models } from "@/lib/models";
import HeroStage from "@/components/home/HeroStage";
import StatsRow, { ProblemSources } from "@/components/home/StatsRow";
import useActiveSection from "@/components/home/useActiveSection";
import { dedication, description, elusiveness, facts, mission, team, teamIntro } from "@/components/home/content";

const sections = [
  { id: "problem", label: "The problem" },
  { id: "models", label: "Models" },
  { id: "try", label: "Try a scan" },
  { id: "performance", label: "Performance" },
  { id: "about", label: "About us" },
  { id: "contact", label: "Contact" },
];
const spyIds = ["top", ...sections.map((s) => s.id)];
const hotspotLinks = { try: "#try", performance: "#performance", problem: "#problem", about: "#about", contact: "#contact" };

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const eyebrow = "text-sm font-medium text-primary";
const h2 = "mt-3 font-heading text-4xl font-semibold tracking-tight text-balance sm:text-6xl";
const lead = "mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground";
const sectionPad = "scroll-mt-4 py-24 sm:py-32";

// Read on the client only: the server and the first client render both assume full motion (no hydration mismatch).
const reducedMotion = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const mq = matchMedia(reducedMotion);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useReducedMotion = () => useSyncExternalStore(subscribeMotion, () => matchMedia(reducedMotion).matches, () => false);
const scrollBehavior = (): ScrollBehavior => (matchMedia(reducedMotion).matches ? "auto" : "smooth");

// In-page links scroll without touching the URL (no hash, no history entry), then move focus there.
function onClickCapture(e: React.MouseEvent) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = (e.target as Element).closest("a")?.getAttribute("href");
  const target = href?.startsWith("#") && document.getElementById(href.slice(1));
  if (!target) return;
  e.preventDefault();
  goToSection(target);
}

function goToSection(target: HTMLElement) {
  target.scrollIntoView({ behavior: scrollBehavior() });
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

export default function Home() {
  const active = useActiveSection(spyIds);
  const [modelId, setModelId] = useState("mri");
  const model = models.find((m) => m.id === modelId)!;
  const modelLine = (
    <p className="mt-4 text-sm text-muted-foreground">Model: {model.name}</p>
  );

  // A visit or reload always starts at the top with the wave (an old #hash is dropped);
  // other pages keep the browser's own scroll restoration.
  useEffect(() => {
    history.scrollRestoration = "manual";
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      history.scrollRestoration = "auto";
    };
  }, []);

  return (
    <div onClickCapture={onClickCapture} className="overflow-x-clip **:[[tabindex='-1']]:outline-none">
      <PillNav active={active} />
      <main>
        <Hero />
        <section id="problem" className={cn(sectionPad, "bg-card")}>
          <div className={cn(wrap, "grid gap-10 lg:grid-cols-12")}>
            <div className="lg:col-span-5">
              <p className={eyebrow}>The problem</p>
              <h2 className={h2}>The elusiveness of brain tumor</h2>
            </div>
            <div className="flex flex-col gap-5 text-lg leading-relaxed text-pretty lg:col-span-7 lg:pt-9">
              {elusiveness.map((p) => (
                <p key={p.slice(0, 20)}>{p}</p>
              ))}
            </div>
            <div className="lg:col-span-12">
              <p className="mt-6 text-sm text-muted-foreground">
                Brain and central nervous system cancer, worldwide. The last figure is from a UK survey.
              </p>
              <StatsRow
                className="mt-4 gap-x-6 gap-y-10"
                itemClassName="border-t border-foreground/15 pt-5"
                valueClassName="font-heading text-4xl font-semibold sm:text-6xl"
              />
              <ProblemSources className="mt-8" />
            </div>
          </div>
        </section>

        <section id="models" className={cn(sectionPad, "bg-sky")}>
          <div className={wrap}>
            <p className={eyebrow}>The models</p>
            <h2 className={h2}>Choose a model</h2>
            <p className={lead}>
              One model is live today and two are planned. The model you pick runs in Try a scan and is the one
              described under Performance.
            </p>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {models.map((m) => (
                <article
                  key={m.name}
                  className={cn(
                    "relative flex flex-col gap-4 rounded-3xl border bg-card p-6 has-[:focus-visible]:bg-primary/15",
                    m.id === modelId && "border-primary ring-2 ring-primary",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-xl font-semibold">
                      {m.links ? (
                        <button
                          type="button"
                          aria-pressed={m.id === modelId}
                          onClick={() => {
                            setModelId(m.id);
                            goToSection(document.getElementById("try")!);
                          }}
                          className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-3xl"
                        >
                          {m.name}
                        </button>
                      ) : (
                        m.name
                      )}
                    </h3>
                    <Badge variant={m.links ? "default" : "secondary"}>{m.links ? "Live" : "Coming soon"}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{m.description}</p>
                  {m.links && (
                    <div className="mt-auto flex flex-wrap gap-2">
                      <Link href="/approach/TensorFlow" className={cn(buttonVariants({ variant: "outline" }), "relative z-10")}>How we built it</Link>
                      <Link href="/code/TensorFlow" className={cn(buttonVariants({ variant: "outline" }), "relative z-10")}>Model code</Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="try" className={sectionPad}>
          <div className={wrap}>
            <p className={eyebrow}>Try a scan</p>
            <h2 className={h2}>Run the classifier on an MRI scan</h2>
            <p className={lead}>
              Pick a sample scan or upload your own. The model runs entirely in your browser, and your images never leave
              your device. For reference only, not a tool of diagnosis.
            </p>
            {modelLine}
            {modelId === "mri" && (
              <div className="mt-12">
                <TensorFlowJS />
              </div>
            )}
          </div>
        </section>

        <section id="performance" className={cn(sectionPad, "bg-sky")}>
          <div className={wrap}>
            <p className={eyebrow}>How it performs</p>
            {modelId === "mri" && (
              <>
                <h2 className={h2}>99% accuracy on 448 test images</h2>
                <p className={lead}>
                  An EfficientNetV2-B3 base with extra convolution, batch normalization and dropout layers, trained by
                  transfer learning for 16 epochs.
                </p>
                {modelLine}
                <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
                  {facts.map(([label, value]) => (
                    <div key={label} className="flex flex-col-reverse gap-1 border-t border-foreground/15 pt-4">
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="font-heading text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl xl:text-[1.75rem]">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-14 grid gap-6">
                  <div className="rounded-3xl bg-card p-5 sm:p-8">
                    <TrainingCurves />
                  </div>
                  <div className="rounded-3xl bg-card p-5 sm:p-8">
                    <ConfusionMatrix />
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        <section id="about" className={sectionPad}>
          <div className={wrap}>
            <p className={eyebrow}>About us</p>
            <h2 className={h2}>Two brothers, one passion</h2>
            <p className={lead}>{teamIntro}</p>
            <p className={cn(lead, "mt-4")}>{dedication}</p>
            <div className="mt-12 grid gap-10 md:grid-cols-2">
              {team.map((t) => (
                <article key={t.name} className="grid grid-cols-[7rem_1fr] gap-5 sm:grid-cols-[10rem_1fr]">
                  <Image {...t.photo} alt={t.photo.alt} className="aspect-[4/5] h-auto w-full rounded-2xl object-cover" sizes="10rem" />
                  <div className="flex flex-col gap-3">
                    <h3 className="font-heading text-2xl font-semibold">{t.name}</h3>
                    <p className="leading-relaxed text-pretty">{t.bio}</p>
                    <p className="flex gap-4 text-sm font-medium">
                      {t.links.map((l) => (
                        <a key={l.href} href={l.href} aria-label={`${t.name} on ${l.label}`} target="_blank" rel="noopener noreferrer" className="underline decoration-primary underline-offset-4 hover:text-primary">
                          {l.label}
                        </a>
                      ))}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className={cn(sectionPad, "bg-card")}>
          <div className={cn(wrap, "grid gap-10 lg:grid-cols-12")}>
            <div className="lg:col-span-5">
              <p className={eyebrow}>Contact</p>
              <h2 className={h2}>Write to us</h2>
              <p className={lead}>Questions about the model or the project go straight to both of us.</p>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <Contact />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function PillNav({ active }: { active: string | null }) {
  const rowRef = useRef<HTMLDivElement>(null);

  // Keeps the highlighted chip visible in the phone's scrolling row.
  useEffect(() => {
    const row = rowRef.current;
    const el = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && el) row.scrollTo({ left: el.offsetLeft - row.offsetLeft - 8, behavior: "smooth" });
  }, [active]);

  return (
    <header className="fixed inset-x-0 top-3 z-40 flex justify-center px-3">
      <nav
        aria-label="Sections"
        className="flex h-12 max-w-full items-center gap-1 rounded-full border bg-background/80 p-1 pl-4 shadow-sm backdrop-blur"
      >
        <a href="#top" className="mr-2 shrink-0 rounded-full font-heading text-lg font-semibold tracking-tight">
          NeuroQ
        </a>
        <div ref={rowRef} className="flex gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              aria-current={active === s.id ? "true" : undefined}
              className="flex h-10 shrink-0 items-center rounded-full px-3.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=true]:bg-secondary aria-[current=true]:text-foreground"
            >
              {s.label}
            </a>
          ))}
        </div>
        <div className="flex shrink-0 items-center border-l pl-0.5">
          <ThemeToggle className="size-10 rounded-full" />
        </div>
      </nav>
    </header>
  );
}

const MOVE_VH = 100;
const PORTRAIT_HOLD_VH = 75;
const BRAIN_HOLD_VH = 100;
const SCROLL_VH = MOVE_VH + PORTRAIT_HOLD_VH + MOVE_VH + BRAIN_HOLD_VH;
const AT_PORTRAIT = MOVE_VH / SCROLL_VH;
const PORTRAIT_END = (MOVE_VH + PORTRAIT_HOLD_VH) / SCROLL_VH;
const AT_BRAIN = (2 * MOVE_VH + PORTRAIT_HOLD_VH) / SCROLL_VH;

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // The scene: 0 body, 0.5 portrait (held), 1 brain (held).
  const p = useTransform(scrollYProgress, [0, AT_PORTRAIT, PORTRAIT_END, AT_BRAIN], [0, 0.5, 0.5, 1]);
  const [phase, setPhase] = useState(0);
  useMotionValueEvent(p, "change", (v) => setPhase(v < 0.24 ? 0 : v < 0.74 ? 1 : 2));

  const copy = [
    useTransform(p, [0, 0.18, 0.26], [1, 1, 0]),
    useTransform(p, [0.24, 0.32, 0.62, 0.7], [0, 1, 1, 0]),
    useTransform(p, [0.78, 0.88], [0, 1]),
  ];

  // A stage dot scrolls to the start of that stage's hold (the top for the body).
  const goTo = (stage: number) => {
    const el = ref.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    window.scrollTo({ top: top + [0, AT_PORTRAIT, AT_BRAIN][stage] * (el.offsetHeight - window.innerHeight), behavior: scrollBehavior() });
  };

  // Reduced motion: no scroll-linked scene, a one-screen hero whose dots switch the stage.
  const [stillStage, setStillStage] = useState(0);
  const blocks = [
    <>
      <p className={eyebrow}>Tools for noticing sooner</p>
      <h1 className="mt-1 font-heading text-5xl font-semibold tracking-[-0.035em] sm:mt-2 sm:text-8xl">NeuroQ</h1>
      <p className="mt-3 max-w-md leading-relaxed text-pretty text-muted-foreground sm:mt-5 sm:text-xl">{description}</p>
      <div className="mt-5 flex flex-wrap items-center gap-4 sm:mt-7">
        <a href="#try" className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-6 text-base")}>Try a scan</a>
        {!reduce && (
          <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
            <ArrowDownIcon className="size-4" aria-hidden /> Scroll for a closer look
          </span>
        )}
      </div>
    </>,
    <>
      <p className={eyebrow}>Who is behind it</p>
      <h2 className="mt-1 font-heading text-4xl font-semibold tracking-tight text-balance sm:mt-2 sm:text-6xl">A closer look</h2>
      <p className="mt-3 max-w-md leading-relaxed text-pretty text-muted-foreground sm:mt-5 sm:text-lg">{mission.split(". ").slice(0, 2).join(". ")}.</p>
    </>,
    <>
      <p className={eyebrow}>Inside</p>
      <h2 className="mt-1 font-heading text-4xl font-semibold tracking-tight text-balance sm:mt-2 sm:text-6xl">Pick where to go</h2>
      <p className="mt-5 hidden max-w-md text-lg leading-relaxed text-pretty text-muted-foreground sm:block">
        NeuroQ is our personal project, developed with the hope of preventing more cases of undetected brain tumors.
        Each region of the brain opens one part of it.
      </p>
    </>,
  ];

  // The title sits over the full-bleed stage; only the text itself takes clicks, so hotspots stay reachable.
  // Phones and tablets: above him. Wide screens: beside him, ending a gap left of his silhouette and level
  // with his head. The calc mirrors HeroScene's body framing (5rem nav + 5.5rem dots = 10.5rem; 1.9 m
  // frame, his head top 0.11 m below it, his reach to the side while waving about 0.7 m; the width shrinks so it never runs off the left).
  // Each block has its own wide-screen place (only opacity crossfades between them). About me: where HeroScene
  // sets it (--title-x/-w, its text ending a gap left of his head as framed there), else (stills) as Welcome.
  // Explore: on the page's content edge (the wrap's), the brain right of it (stills: as Welcome, --explore-x/-w).
  const overlay = cn(wrap, "pointer-events-none relative pt-20 sm:pt-24 xl:max-w-none");
  const wideTop = "xl:absolute xl:top-[calc(5rem+(100dvh-10.5rem)*0.058)]";
  const welcomeX = "xl:right-[calc(50%+(100dvh-10.5rem)*0.37+0.5rem)] xl:w-[min(24rem,calc(50%-(100dvh-10.5rem)*0.37-2.5rem))]";
  const wideX = [
    welcomeX,
    "xl:right-[calc(50%+(100dvh-10.5rem)*0.37+0.5rem)] xl:left-[var(--title-x,auto)] xl:w-[var(--title-w,min(24rem,calc(50%-(100dvh-10.5rem)*0.37-2.5rem)))]",
    "xl:right-[calc(50%+(100dvh-10.5rem)*0.37+0.5rem)] xl:left-[var(--explore-x,max(2rem,50%-34rem))] xl:w-[var(--explore-w,24rem)]",
  ];
  const titleBox = cn("pointer-events-auto grid max-w-md", wideTop, welcomeX);

  if (reduce) {
    return (
      <section id="top" ref={ref} className="relative h-dvh overflow-hidden">
        <HeroStage stage={stillStage} onStageChange={setStillStage} hotspotLinks={hotspotLinks} className="absolute inset-0" />
        <div className={overlay}>
          <div data-hero-copy className={titleBox}>{blocks[0]}</div>
        </div>
      </section>
    );
  }

  return (
    <section id="top" ref={ref} className="h-[475vh]">
      <div className="sticky top-0 h-dvh overflow-hidden">
        <HeroStage progress={p} onStageChange={goTo} hotspotLinks={hotspotLinks} className="peer absolute inset-0" />
        {/* The stills' brain is centred: there Explore stays where Welcome is. */}
        <div className={cn(overlay, "peer-data-[scene=stills]:[--explore-x:auto] peer-data-[scene=stills]:[--explore-w:min(24rem,calc(50%-(100dvh-10.5rem)*0.37-2.5rem))]")}>
          {/* Only the current block takes clicks, and only its own height (the speech bubble can sit below it). */}
          <div className="pointer-events-none grid max-w-md xl:contents">
            {blocks.map((b, i) => (
              <motion.div
                key={i}
                style={{ opacity: copy[i] }}
                inert={phase !== i}
                data-hero-copy
                className={cn("pointer-events-auto col-start-1 row-start-1 self-start", wideTop, wideX[i])}
              >
                {b}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

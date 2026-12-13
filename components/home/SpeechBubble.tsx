"use client";

import { useEffect, useId, useRef, useState, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { brainFacts, greetings, portraitFacts } from "@/components/home/content";

// One entry, picked uniformly at random on the client after mount (so the server and first client render
// match), kept while the component stays mounted; null before that and for an empty list. next() picks
// another at random, none twice until all are seen (then any but the current one); seen is kept in memory only.
function useCycle<T>(list: readonly T[]) {
  const [i, setI] = useState(-1);
  const seen = useRef(new Set<number>());
  useEffect(() => {
    const first = Math.floor(Math.random() * list.length);
    seen.current = new Set([first]);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a client-only pick, once
    setI(first);
  }, [list]);
  const next = () => {
    let candidates = [...list.keys()].filter((k) => !seen.current.has(k));
    if (!candidates.length) {
      seen.current.clear();
      candidates = [...list.keys()].filter((k) => k !== i);
    }
    const k = candidates[Math.floor(Math.random() * candidates.length)];
    seen.current.add(k);
    setI(k);
  };
  return [list[i] ?? null, next, list.length > 1, i] as const;
}

export default function SpeechBubble({
  ref,
  say,
  reduce,
  side,
  className,
}: {
  ref?: Ref<HTMLDivElement>;
  /** The stage whose message it shows (one picked per stage from content.ts), or none. */
  say: "body" | "portrait" | "brain" | null;
  reduce: boolean;
  /** Which side of him (or the brain) it is on; the scene sets it, with --tail, each frame. */
  side?: "right" | "left" | "above" | "below" | "none";
  className?: string;
}) {
  const body = useCycle(greetings);
  const portrait = useCycle(portraitFacts);
  const brain = useCycle(brainFacts);
  const fact = brain[0];
  const [shown, next, canCycle, index] = say === "body" ? body : say === "portrait" ? portrait : say === "brain" ? brain : [null, undefined, false, -1];
  const text = typeof shown === "string" ? shown : shown?.text;
  const [taught, setTaught] = useState(false);
  // Only a change the visitor asked for (cycling) is announced; scroll-driven stage changes are not.
  const [asked, setAsked] = useState(false);
  const [askedSay, setAskedSay] = useState(say);
  if (say !== askedSay) {
    setAskedSay(say);
    setAsked(false);
  }
  // Set when the bubble's button had focus as it cycled, so the next button takes it over once it mounts.
  const refocus = useRef(false);
  const hintId = useId();
  return (
    <div ref={ref} data-side={side} className={cn("group pointer-events-none absolute w-max", className)}>
      <span role="status" className="sr-only">{asked ? text : ""}</span>
      <AnimatePresence mode="wait" initial={!reduce}>
        {text && (
          <motion.div
            key={`${say}-${index}`}
            data-testid="speech-bubble"
            onClick={
              canCycle
                ? (e) => {
                    refocus.current = e.currentTarget.contains(document.activeElement);
                    next?.();
                    setTaught(true);
                    setAsked(true);
                  }
                : undefined
            }
            initial={reduce ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduce ? 1 : 0.85 }}
            transition={reduce ? { duration: 0 } : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={cn("relative flex max-w-72 flex-col gap-2 rounded-3xl border bg-card px-5 py-4 text-base leading-relaxed text-pretty text-card-foreground shadow-md group-data-[side=above]:origin-[var(--tail)_100%] group-data-[side=below]:origin-[var(--tail)_0] group-data-[side=left]:origin-[100%_var(--tail)] group-data-[side=right]:origin-[0_var(--tail)] sm:max-w-96 sm:px-6 sm:py-5 sm:text-lg", say === "brain" && "max-w-none sm:max-w-none lg:max-w-96", canCycle && "pointer-events-auto cursor-pointer")}
          >
            <p>
              {canCycle ? (
                <button
                  ref={(el) => {
                    if (el && refocus.current && el !== document.activeElement) {
                      refocus.current = false;
                      el.focus({ preventScroll: true });
                    }
                  }}
                  type="button"
                  title="Show another message"
                  aria-describedby={hintId}
                  className="cursor-pointer rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {text}
                </button>
              ) : (
                text
              )}
            </p>
            {canCycle && (
              <span id={hintId} hidden>
                Activate to show another message
              </span>
            )}
            {say === "brain" && fact && (
              <p className="text-sm text-muted-foreground">
                Source:{" "}
                <a
                  href={fact.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="pointer-events-auto rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {fact.source}
                </a>
              </p>
            )}
            {canCycle && !taught && (
              <p aria-hidden className={cn("text-xs text-muted-foreground", say === "brain" && "hidden xl:block")}>
                <span className="pointer-fine:hidden">Tap for another</span>
                <span className="hidden pointer-fine:inline">Click for another</span>
              </p>
            )}
            <span
              aria-hidden
              className="absolute size-4 rotate-45 bg-card group-data-[side=above]:-bottom-[8.5px] group-data-[side=above]:left-(--tail) group-data-[side=above]:-translate-x-1/2 group-data-[side=above]:border-r group-data-[side=above]:border-b group-data-[side=below]:-top-[8.5px] group-data-[side=below]:left-(--tail) group-data-[side=below]:-translate-x-1/2 group-data-[side=below]:border-t group-data-[side=below]:border-l group-data-[side=left]:top-(--tail) group-data-[side=left]:-right-[8.5px] group-data-[side=left]:-translate-y-1/2 group-data-[side=left]:border-t group-data-[side=left]:border-r group-data-[side=none]:hidden group-data-[side=right]:top-(--tail) group-data-[side=right]:-left-[8.5px] group-data-[side=right]:-translate-y-1/2 group-data-[side=right]:border-b group-data-[side=right]:border-l"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

"use client";

import { useEffect, useState, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { brainFacts, greetings, portraitFacts } from "@/components/home/content";

// One entry, picked uniformly at random on the client after mount (so the server and first client render
// match), kept while the component stays mounted; null before that and for an empty list.
function useRandomPick<T>(list: readonly T[]): T | null {
  const [i, setI] = useState(-1);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- a client-only pick, once
  useEffect(() => setI(Math.floor(Math.random() * list.length)), [list]);
  return list[i] ?? null;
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
  const greeting = useRandomPick(greetings);
  const portraitFact = useRandomPick(portraitFacts);
  const fact = useRandomPick(brainFacts);
  const text = say === "body" ? greeting : say === "portrait" ? portraitFact : say === "brain" ? fact?.text : null;
  return (
    <div ref={ref} aria-live="polite" data-side={side} className={cn("group pointer-events-none absolute w-max", className)}>
      <AnimatePresence mode="wait" initial={!reduce}>
        {text && (
          <motion.div
            key={say}
            data-testid="speech-bubble"
            initial={reduce ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduce ? 1 : 0.85 }}
            transition={reduce ? { duration: 0 } : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={cn("relative flex max-w-72 flex-col gap-2 rounded-3xl border bg-card px-5 py-4 text-base leading-relaxed text-pretty text-card-foreground shadow-md group-data-[side=above]:origin-[var(--tail)_100%] group-data-[side=below]:origin-[var(--tail)_0] group-data-[side=left]:origin-[100%_var(--tail)] group-data-[side=right]:origin-[0_var(--tail)] sm:max-w-96 sm:px-6 sm:py-5 sm:text-lg", say === "brain" && "max-sm:max-w-none")}
          >
            <p>{text}</p>
            {say === "brain" && fact && (
              <p className="text-sm text-muted-foreground">
                Source:{" "}
                <a
                  href={fact.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {fact.source}
                </a>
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

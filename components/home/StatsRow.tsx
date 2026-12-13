"use client";

import { useRef } from "react";
import { useInView } from "motion/react";
import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";
import { problemSources, stats } from "@/components/home/content";

const link =
  "underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// The four home-page figures, each with a link to its source; each counts up once it scrolls into view.
export default function StatsRow({
  className,
  itemClassName,
  valueClassName,
}: {
  className?: string;
  itemClassName?: string;
  valueClassName?: string;
}) {
  const ref = useRef<HTMLDListElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.4 });
  return (
    <dl ref={ref} className={cn("grid grid-cols-2 gap-4 lg:grid-cols-4", className)}>
      {stats.map(({ value, suffix, label, source }) => (
        <div key={label} className={cn("flex flex-col gap-1", itemClassName)}>
          <dt className="text-sm text-muted-foreground">
            <span>{label}</span>
            <a href={source.href} target="_blank" rel="noopener noreferrer" aria-label={`Source: ${source.label}`} className={cn(link, "mt-1 block w-fit text-xs")}>
              Source
            </a>
          </dt>
          <dd className={cn("order-first text-3xl font-semibold tracking-tight text-primary tabular-nums sm:text-4xl", valueClassName)}>
            <NumberFlow value={visible ? value : 0} suffix={suffix} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProblemSources({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      Sources:{" "}
      {problemSources.map((s, i) => (
        <span key={s.href}>
          {i > 0 && "; "}
          <a href={s.href} target="_blank" rel="noopener noreferrer" className={link}>
            {s.label}
          </a>
        </span>
      ))}
    </p>
  );
}

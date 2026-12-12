"use client";

import { useRef } from "react";
import { useInView } from "motion/react";
import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";
import { stats, statsSource } from "@/components/home/content";

// The four home-page figures; each counts up once it scrolls into view.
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
      {stats.map(({ value, suffix, label }) => (
        <div key={label} className={cn("flex flex-col-reverse gap-1", itemClassName)}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className={cn("text-3xl font-semibold tracking-tight text-primary tabular-nums sm:text-4xl", valueClassName)}>
            <NumberFlow value={visible ? value : 0} suffix={suffix} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function StatsSource({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      Source:{" "}
      <a
        href={statsSource.href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        {statsSource.label}
      </a>{" "}
      (via radiologybusiness.com)
    </p>
  );
}

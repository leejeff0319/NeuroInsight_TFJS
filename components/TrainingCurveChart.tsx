"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { BEST_EPOCH, epochs } from "@/lib/trainingResults";

// Kept in its own file so ResultFigures can load recharts lazily (the charts sit far below the fold).
export default function TrainingCurveChart({
  name,
  train,
  val,
  domain,
  ticks,
  unit,
}: {
  name: string;
  train: "loss" | "acc";
  val: "valLoss" | "valAcc";
  domain: [number, number];
  ticks: number[];
  unit: string;
}) {
  const config = {
    [train]: { label: "Training", color: "var(--chart-1)" },
    [val]: { label: "Validation", color: "var(--chart-2)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer
      config={config}
      className="aspect-auto h-64 w-full dark:[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground"
    >
      <LineChart data={epochs} margin={{ top: 16, left: 0, right: 12 }} title={name}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="epoch" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis domain={domain} ticks={ticks} tickLine={false} axisLine={false} width={44} unit={unit} />
        <ReferenceLine
          x={BEST_EPOCH}
          stroke="var(--muted-foreground)"
          strokeDasharray="3 3"
          label={{ value: "Best", position: "top", fill: "var(--muted-foreground)", fontSize: 11 }}
        />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Epoch ${p[0]?.payload.epoch}`} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line dataKey={train} stroke={`var(--color-${train})`} strokeWidth={2} dot={false} />
        <Line dataKey={val} stroke={`var(--color-${val})`} strokeWidth={2} strokeDasharray="5 3" dot={false} />
      </LineChart>
    </ChartContainer>
  );
}

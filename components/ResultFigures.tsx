"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { BEST_EPOCH, classes, confusion, epochs, misclassified, report, reportSummary } from "@/lib/trainingResults";

const curves: { title: string; train: "loss" | "acc"; val: "valLoss" | "valAcc"; domain: [number, number]; ticks: number[]; unit: string }[] = [
  { title: "Loss", train: "loss", val: "valLoss", domain: [0, 2], ticks: [0, 0.5, 1, 1.5, 2], unit: "" },
  { title: "Accuracy (%)", train: "acc", val: "valAcc", domain: [40, 100], ticks: [40, 60, 80, 100], unit: "%" },
];

export function TrainingCurves() {
  return (
    <figure className="flex flex-col gap-3">
      <div className="grid gap-6 md:grid-cols-2">
        {curves.map(({ title, train, val, domain, ticks, unit }) => {
          const config = {
            [train]: { label: "Training", color: "var(--chart-1)" },
            [val]: { label: "Validation", color: "var(--chart-2)" },
          } satisfies ChartConfig;
          return (
            <div key={title} className="flex flex-col gap-2">
              <h3 className="text-sm font-medium">{title}</h3>
              <ChartContainer
                config={config}
                className="aspect-auto h-64 w-full dark:[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground"
              >
                <LineChart data={epochs} margin={{ top: 16, left: 0, right: 12 }}>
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
            </div>
          );
        })}
      </div>
      <figcaption className="text-sm text-muted-foreground">
        Training halted at epoch 16 after 3 learning-rate adjustments; 8 min 12 s total. Best validation accuracy at epoch {BEST_EPOCH}.
      </figcaption>
    </figure>
  );
}

export function ConfusionMatrix() {
  return (
    <figure className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-lg border p-1 sm:p-3">
        <table className="mx-auto w-full border-separate border-spacing-px text-[10px] tabular-nums sm:w-auto sm:min-w-xl sm:border-spacing-0.5 sm:text-xs">
          <caption className="sr-only">Confusion matrix of 448 test images; rows are true classes, columns are predicted classes</caption>
          <thead>
            <tr>
              <th scope="col" className="text-right align-bottom font-normal text-muted-foreground">
                <span className="hidden sm:inline">True / Predicted</span>
              </th>
              {classes.map((c) => (
                <th key={c} scope="col" title={c} className="h-10 align-bottom font-normal text-muted-foreground sm:h-32 sm:px-0.5">
                  <span className="inline-block rotate-180 leading-none [writing-mode:vertical-rl] sm:leading-normal">
                    <span aria-hidden className="sm:hidden">{c.slice(0, 4)}</span>
                    <span className="sr-only sm:not-sr-only">{c}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {classes.map((actual, r) => {
              const total = confusion[r].reduce((a, b) => a + b, 0);
              return (
                <tr key={actual}>
                  <th scope="row" title={actual} className="pr-1 text-right font-normal whitespace-nowrap text-muted-foreground sm:pr-2">
                    <span aria-hidden className="sm:hidden">{actual.slice(0, 4)}</span>
                    <span className="sr-only sm:not-sr-only">{actual}</span>
                  </th>
                  {confusion[r].map((n, c) => {
                    const pct = n ? Math.max(15, (n / total) * 100) : 0;
                    return (
                      <td
                        key={c}
                        title={`True ${actual}, predicted ${classes[c]}: ${n}`}
                        style={n ? { backgroundColor: `color-mix(in oklch, var(--primary) ${pct}%, transparent)` } : undefined}
                        className={cn(
                          "h-5 rounded-sm bg-muted/40 text-center sm:size-8",
                          pct > 50 ? "font-medium text-primary-foreground" : "text-foreground"
                        )}
                      >
                        {n || ""}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption className="text-sm text-muted-foreground">
        <span className="sm:hidden">Rows are true classes, columns are predicted. </span>
        Only 4 of 448 test images were misclassified:{" "}
        {misclassified.map((m) => `${m.count} ${m.actual} as ${m.predicted}`).join("; ")}.
      </figcaption>
    </figure>
  );
}

const fmt = (v: number) => v.toFixed(2);
const metric = (v: number) => cn("px-1.5 py-2 sm:px-3 text-right", v < 1 ? "font-medium text-foreground" : "text-muted-foreground");

export function ClassificationReport() {
  const rows = [
    { label: "Macro avg", ...reportSummary.macro },
    { label: "Weighted avg", ...reportSummary.weighted },
  ];
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs tabular-nums sm:text-sm">
        <caption className="sr-only">Precision, recall and F1 score per class on the test set</caption>
        <thead className="border-b bg-muted/50 text-muted-foreground">
          <tr>
            <th scope="col" className="px-1.5 py-2 sm:px-3 text-left font-medium">Class</th>
            <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-medium"><span aria-hidden className="sm:hidden">Prec.</span><span className="sr-only sm:not-sr-only">Precision</span></th>
            <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-medium"><span aria-hidden className="sm:hidden">Rec.</span><span className="sr-only sm:not-sr-only">Recall</span></th>
            <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-medium">F1</th>
            <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-medium"><span aria-hidden className="sm:hidden">n</span><span className="sr-only sm:not-sr-only">Support</span></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {report.map((r) => (
            <tr key={r.name}>
              <th scope="row" className="px-1.5 py-2 sm:px-3 text-left font-normal">{r.name}</th>
              <td className={metric(r.precision)}>{fmt(r.precision)}</td>
              <td className={metric(r.recall)}>{fmt(r.recall)}</td>
              <td className={metric(r.f1)}>{fmt(r.f1)}</td>
              <td className="px-1.5 py-2 sm:px-3 text-right text-muted-foreground">{r.support}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="divide-y border-t-2 font-medium">
          <tr>
            <th scope="row" className="px-1.5 py-2 sm:px-3 text-left font-medium">Accuracy</th>
            <td colSpan={2} />
            <td className="px-1.5 py-2 sm:px-3 text-right">{fmt(reportSummary.accuracy)}</td>
            <td className="px-1.5 py-2 sm:px-3 text-right">{reportSummary.support}</td>
          </tr>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row" className="px-1.5 py-2 sm:px-3 text-left font-medium">{r.label}</th>
              <td className="px-1.5 py-2 sm:px-3 text-right">{fmt(r.precision)}</td>
              <td className="px-1.5 py-2 sm:px-3 text-right">{fmt(r.recall)}</td>
              <td className="px-1.5 py-2 sm:px-3 text-right">{fmt(r.f1)}</td>
              <td className="px-1.5 py-2 sm:px-3 text-right">{reportSummary.support}</td>
            </tr>
          ))}
        </tfoot>
      </table>
    </div>
  );
}

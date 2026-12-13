"use client";

import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

// Kept in its own file so TensorFlowJS can load recharts lazily (it sits in a closed <details>).
export default function ClassConfidenceChart({ data, highlight }: { data: { name: string; value: number }[]; highlight: string }) {
	const top = data[0];
	return (
		<ChartContainer
			config={{ value: { label: "Confidence (%)", color: "var(--primary)" } }}
			className="mt-3 aspect-auto h-115 w-full dark:[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground"
		>
			<BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }} title="Confidence for each of the 15 classes">
				<XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
				<YAxis type="category" dataKey="name" width={130} interval={0} />
				<ChartTooltip content={<ChartTooltipContent />} />
				<Bar dataKey="value" radius={6}>
					{data.map((d) => (
						<Cell key={d.name} fill={d === top ? highlight : "var(--color-value)"} fillOpacity={d === top ? 1 : 0.45} />
					))}
				</Bar>
			</BarChart>
		</ChartContainer>
	);
}

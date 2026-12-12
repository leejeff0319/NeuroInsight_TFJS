"use client";

import { useState } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

// A function call that reveals the function's source on hover, keyboard focus or tap.
export default function CallSite({ call, source }: { call: React.ReactNode; source: React.ReactNode }) {
	const [open, setOpen] = useState(false);
	return (
		<HoverCard open={open} onOpenChange={setOpen}>
			<HoverCardTrigger
				render={<div role="button" tabIndex={0} />}
				aria-label="Show function source"
				onClick={() => setOpen(true)}
				className="cursor-help bg-secondary/60 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 [&_pre]:bg-transparent!"
			>
				{call}
			</HoverCardTrigger>
			<HoverCardContent
				align="start"
				className="max-h-[60vh] w-[min(92vw,48rem)] overflow-auto p-0 py-3"
			>
				{source}
			</HoverCardContent>
		</HoverCard>
	);
}

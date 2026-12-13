import { InfoIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=hospital+neurology+near+me";

// Shown for a high tumor score on an uploaded scan. The site never asks for location; Google Maps handles that.
export default function ScoreAdvice({ label, percent }: { label: string; percent: number }) {
	return (
		<Alert>
			<InfoIcon />
			<AlertTitle>A high score is not a diagnosis</AlertTitle>
			<AlertDescription>
				<p>
					The model scored this scan {percent.toLocaleString("en-US", { maximumFractionDigits: 1 })}% for {label.toLowerCase()}. A score like this cannot confirm or rule out a tumor. If this is your own scan, or you have symptoms that worry you, a doctor or a hospital with a neurology department can review it.
				</p>
				<p>
					<a href={MAPS_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
						Find hospitals near you on Google Maps
					</a>
				</p>
			</AlertDescription>
		</Alert>
	);
}

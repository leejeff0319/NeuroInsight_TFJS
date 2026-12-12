"use client";

import React, { useState, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";
import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import NumberFlow from "@number-flow/react";
import { toast } from "sonner";
import { InfoIcon, Loader2Icon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const classNames = [
	"Astrocytoma",
	"Normal",
	"Carcinoma",
	"Ependimoma",
	"Ganglioma",
	"Germinoma",
	"Glioblastoma",
	"Granuloma",
	"Meduloblastoma",
	"Meningioma",
	"Neurocytoma",
	"Oligodendroglioma",
	"Paplioma",
	"Schwannoma",
	"Tuberculoma"
]


const TensorFlowJS: React.FC = () => {
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	const [model, setModel] = useState<tf.LayersModel | null>(null);
	const [prediction, setPrediction] = useState<string | null>(null);
	const [predictionData, setPredictionData] = useState<{ labels: string[], values: number[] } | null>(null);
	const [loadFailed, setLoadFailed] = useState(false);


	useEffect(() => {
		loadModel();
	}, []);

	const loadModel = async (): Promise<void> => {

		try {
			// Normalization Layer Debugging for TFJS
			class Normalization extends tf.layers.Layer {
				constructor(config: tf.serialization.ConfigDict) {
					super(config);
				}

				call(inputs: tf.Tensor | tf.Tensor[]): tf.Tensor | tf.Tensor[] {
					return tf.tidy(() => {
						const input = Array.isArray(inputs) ? inputs[0] : inputs;
						const mean = tf.mean(input, -1, true);
						const variance = tf.moments(input, [-1], true).variance as tf.Tensor;
						return input.sub(mean).div(tf.sqrt(variance.add(tf.backend().epsilon())));
					});
				}

				static className = "Normalization";
			}

			tf.serialization.registerClass(Normalization);

			const loadedModel = await tf.loadLayersModel("/TensorFlowModel/model_saved/1/model1/model.json");
			console.log("Model loaded:", loadedModel.summary());
			setModel(loadedModel);
		} catch (error) {
			console.error("Failed to load model:", error);
			setLoadFailed(true);
			toast.error("Failed to load the model. Please refresh the page to try again.");
		}
	};

	const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
		const file = event.target.files?.[0];
		if (file && file.type.substr(0, 5) === "image") {
			setSelectedFile(file);
			setPreviewUrl(URL.createObjectURL(file));
		} else {
			setSelectedFile(null);
			setPreviewUrl(null);
		}
	};

	const preprocessImage = async (imageFile: File): Promise<tf.Tensor4D> => {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = (e: ProgressEvent<FileReader>) => {
				const img = new Image();
				img.onload = () => {
					const tensor = tf.tidy(() => {
						return tf.browser.fromPixels(img)
							.resizeBilinear([224, 224])
							.toFloat()
							.div(tf.scalar(255))
							.expandDims(0);
					});
					// Print output of preprocessing here

					console.log("Preprocessed tensor shape:", tensor.shape);
					console.log("Preprocessed tensor dtype:", tensor.dtype);

					resolve(tensor as tf.Tensor4D);

				};
				img.onerror = reject;
				img.src = e.target?.result as string;
			};
			reader.onerror = reject;
			reader.readAsDataURL(imageFile);
		});
	};

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
		event.preventDefault();
		if (!selectedFile || !model) {
			toast.error("Please select an image file and ensure the model is loaded");
			return;
		}

		try {
			// Image preprocessing
			const tensor = await preprocessImage(selectedFile);

			// Run model
			const predictions = await model.predict(tensor) as tf.Tensor;

			// Prediction results
			const result = await predictions.data();
			console.log("Raw prediction results: ", result);

			// Interpret results
			const classIndex = Array.from(result).indexOf(Math.max(...Array.from(result)));
			const className = classNames[classIndex];
			setPrediction(`Predicted class: ${className}`);
			
			// Set Prediction Data
			setPredictionData({
				labels: classNames,
				values: Array.from(result)
			});
	
			// Reset model
			tensor.dispose();
			predictions.dispose();

		} catch (error) {
			console.error("Error processing image", error);
			setPrediction("Error processing image");
			toast.error("Error processing image");
		}
	};

	const chartData = predictionData
		? predictionData.labels
			.map((name, i) => ({ name, value: +(predictionData.values[i] * 100).toFixed(2) }))
			.sort((a, b) => b.value - a.value)
		: [];
	const top = chartData[0];
	const highlight = top?.name === "Normal" ? "var(--success)" : "var(--accent)";
	const ink = top?.name === "Normal" ? "var(--success-foreground)" : "var(--accent-foreground)";

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-xl">Upload Image for Analysis</CardTitle>
				<CardDescription>
					{model ? "Model ready." : loadFailed ? "The model failed to load. Please refresh the page to try again." : (
						<span className="inline-flex items-center gap-2"><Loader2Icon className="size-4 animate-spin" /> Loading model...</span>
					)}
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-6">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<Input
						type="file"
						onChange={handleFileChange}
						accept="image/*"
						aria-label="MRI image"
						className="h-10 py-1.5"
					/>
					{previewUrl && (
						// eslint-disable-next-line @next/next/no-img-element -- local blob preview
						<img src={previewUrl} alt="Preview" className="max-h-72 w-auto self-start rounded-lg border" />
					)}
					<div className="flex flex-wrap items-center gap-3">
						<Button type="submit" size="lg" className="h-10 px-5" disabled={!model}>
							Analyze Image
						</Button>
						{!model && (
							<span className="text-sm text-muted-foreground">
								{loadFailed ? "Unavailable: the model failed to load." : "Waiting for the model to load..."}
							</span>
						)}
					</div>
				</form>
				{!model && !loadFailed && <Skeleton className="h-24 w-full" />}

				{top && (
					<div className="flex flex-col gap-4">
						<div className="rounded-xl p-4" style={{ backgroundColor: highlight, color: ink }}>
							<p className="text-sm font-medium">{prediction}</p>
							<p className="text-3xl font-semibold tracking-tight">
								{top.name}{" "}
								<NumberFlow value={top.value} suffix="%" format={{ maximumFractionDigits: 1 }} />
							</p>
						</div>
						<ChartContainer
							config={{ value: { label: "Confidence (%)", color: "var(--primary)" } }}
							className="aspect-auto h-[460px] w-full dark:[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground"
						>
							<BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
								<XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
								<YAxis type="category" dataKey="name" width={130} interval={0} />
								<ChartTooltip content={<ChartTooltipContent />} />
								<Bar dataKey="value" radius={6}>
									{chartData.map((d) => (
										<Cell key={d.name} fill={d === top ? highlight : "var(--color-value)"} fillOpacity={d === top ? 1 : 0.45} />
									))}
								</Bar>
							</BarChart>
						</ChartContainer>
					</div>
				)}
				{!top && prediction && <p className="text-sm text-muted-foreground">{prediction}</p>}

				<Alert>
					<InfoIcon />
					<AlertTitle>For reference only</AlertTitle>
					<AlertDescription>
						These models should merely be used as a point of reference and never as a tool of diagnosis! Please refer to a physician if these results show up as positive.
						We will NOT be saving your images on any servers and all the analysis will be client-sided, meaning that everything will be run on your personal machine.
					</AlertDescription>
				</Alert>
			</CardContent>
		</Card>
	);
};

export default TensorFlowJS;

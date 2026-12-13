"use client";

import React, { useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import type * as TF from "@tensorflow/tfjs";
import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import NumberFlow from "@number-flow/react";
import { toast } from "sonner";
import { InfoIcon, Loader2Icon, UploadIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { classInfo, classNames, dataset, samples, type Sample } from "@/lib/samples";
import { models } from "@/lib/models";
import ScoreAdvice from "@/components/ScoreAdvice";

const adviseAbove = models.find((m) => m.id === "mri")?.adviseAbove ?? Infinity;

// TensorFlow.js is imported on demand so it is not part of the page's initial JavaScript.
// The promise is kept for the life of the page so the custom layer is registered only once.
let tfPromise: Promise<typeof TF> | null = null;
const loadTf = (): Promise<typeof TF> => {
	tfPromise ??= import("@tensorflow/tfjs")
		.then((tf) => {
			// Normalization Layer Debugging for TFJS
			class Normalization extends tf.layers.Layer {
				private mean: number[];
				private variance: number[];

				constructor(config: TF.serialization.ConfigDict) {
					super(config);
					this.mean = config.mean as number[];
					this.variance = config.variance as number[];
				}

				call(inputs: TF.Tensor | TF.Tensor[]): TF.Tensor | TF.Tensor[] {
					return tf.tidy(() => {
						const input = Array.isArray(inputs) ? inputs[0] : inputs;
						return input.sub(this.mean).div(tf.sqrt(this.variance));
					});
				}

				static className = "Normalization";
			}

			tf.serialization.registerClass(Normalization);
			return tf;
		})
		.catch((error) => {
			tfPromise = null;
			throw error;
		});
	return tfPromise;
};

type LoadedModel = { tf: typeof TF; model: TF.LayersModel; cam: { model: TF.LayersModel; kernel: TF.Tensor } | null };

const buildCam = (tf: typeof TF, model: TF.LayersModel): LoadedModel["cam"] => {
	const layers = model.layers;
	const pool = layers.findIndex((l) => l.getClassName() === "GlobalAveragePooling2D");
	const dense = layers[layers.length - 1];
	if (pool < 0 || dense.getClassName() !== "Dense") return null;
	if (!layers.slice(pool + 1, -1).every((l) => l.getClassName() === "Dropout")) return null;
	return {
		model: tf.model({ inputs: model.inputs, outputs: [layers[pool].input as TF.SymbolicTensor, model.outputs[0]] }),
		kernel: dense.getWeights()[0],
	};
};

const MODEL_CACHE = "neuroq-model-1"; // bump when the model files change
const cachedFetch: typeof fetch = async (input, init) => {
	if (!("caches" in globalThis)) return fetch(input, init);
	const request = new Request(input, init);
	// Any cache failure (quota, private mode) falls back to the plain network response.
	let cache: Cache | undefined;
	try {
		cache = await caches.open(MODEL_CACHE);
		const hit = await cache.match(request);
		if (hit) return hit;
	} catch {}
	const res = await fetch(request);
	if (res.ok && cache) await cache.put(request, res.clone()).catch(() => {});
	return res;
};

const TensorFlowJS: React.FC = () => {
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	const [selectedSample, setSelectedSample] = useState<Sample | null>(null);
	const [knownLabel, setKnownLabel] = useState<string | null>(null);
	const [analysedUpload, setAnalysedUpload] = useState(false); // the analysed image was not a built-in sample
	const [prediction, setPrediction] = useState<string | null>(null);
	const [predictionData, setPredictionData] = useState<{ labels: string[], values: number[] } | null>(null);
	const [modelStatus, setModelStatus] = useState<"idle" | "loading" | "ready" | "failed">("idle");
	const [progress, setProgress] = useState(0);
	const [analyzing, setAnalyzing] = useState(false);
	const [heatmap, setHeatmap] = useState<Float32Array | null>(null); // 224x224, 0..1
	const [showHeatmap, setShowHeatmap] = useState(false);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const modelRef = useRef<Promise<LoadedModel | null> | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	// Downloads the model once; concurrent callers share the same promise.
	// Resolves to null on failure and forgets the promise, so a later call retries.
	const loadModel = (): Promise<LoadedModel | null> => {
		modelRef.current ??= (async () => {
			setModelStatus("loading");
			setProgress(0);
			const tf = await loadTf();
			const loadedModel = await tf.loadLayersModel("/TensorFlowModel/model_saved/1/model1/model.json", {
				onProgress: (fraction) => setProgress(Math.round(fraction * 100)),
				fetchFunc: cachedFetch,
			});
			console.log("Model loaded:", loadedModel.summary());
			setModelStatus("ready");
			return { tf, model: loadedModel, cam: buildCam(tf, loadedModel) };
		})().catch((error) => {
			console.error("Failed to load model:", error);
			modelRef.current = null;
			setModelStatus("failed");
			toast.error("Failed to load the model. Check your connection and try again.");
			return null;
		});
		return modelRef.current;
	};

	// Choosing an image is the signal to start downloading the model.
	const selectImage = (file: File | null, sample: Sample | null = null): void => {
		setSelectedFile(file);
		setPreviewUrl(file ? URL.createObjectURL(file) : null);
		setSelectedSample(sample);
		setKnownLabel(null);
		setHeatmap(null);
		if (file) loadModel();
	};

	// One warm hue; alpha follows the map (max about 0.6) so the scan stays readable underneath.
	useEffect(() => {
		const ctx = canvasRef.current?.getContext("2d");
		if (!ctx || !heatmap) return;
		const image = ctx.createImageData(224, 224);
		heatmap.forEach((v, i) => image.data.set([255, 80, 20, v * 153], i * 4));
		ctx.putImageData(image, 0, 0);
	}, [heatmap]);

	const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
		const file = event.target.files?.[0];
		if (file && file.type.substr(0, 5) === "image") {
			selectImage(file);
		} else {
			selectImage(null);
		}
	};

	// Counts nested dragenter/dragleave pairs so moving over child elements does not flicker.
	const dragDepth = useRef(0);
	const [dragging, setDragging] = useState(false);

	const handleDrop = (event: React.DragEvent<HTMLDivElement>): void => {
		event.preventDefault();
		dragDepth.current = 0;
		setDragging(false);
		const file = event.dataTransfer.files[0];
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			toast.error("Please drop an image file.");
			return;
		}
		if (fileInputRef.current) fileInputRef.current.value = "";
		selectImage(file);
	};

	// A sample goes through the same File path as an upload.
	const handleSample = async (sample: Sample): Promise<void> => {
		const blob = await (await fetch(sample.src)).blob();
		if (fileInputRef.current) fileInputRef.current.value = "";
		selectImage(new File([blob], sample.src.split("/").pop() ?? "sample", { type: blob.type }), sample);
	};

	const preprocessImage = async (imageFile: File, tf: typeof TF): Promise<TF.Tensor4D> => {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = (e: ProgressEvent<FileReader>) => {
				const img = new Image();
				img.onload = () => {
					const tensor = tf.tidy(() => {
						return tf.browser.fromPixels(img)
							.resizeBilinear([224, 224])
							.toFloat()
							.expandDims(0);
					});
					// Print output of preprocessing here

					console.log("Preprocessed tensor shape:", tensor.shape);
					console.log("Preprocessed tensor dtype:", tensor.dtype);

					resolve(tensor as TF.Tensor4D);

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
		if (!selectedFile) {
			toast.error("Please select an image file and ensure the model is loaded");
			return;
		}

		setAnalyzing(true);
		try {
			// Waits for the download if it is still in flight
			const loaded = await loadModel();
			if (!loaded) return;
			const { tf, model, cam } = loaded;

			// Image preprocessing
			const tensor = await preprocessImage(selectedFile, tf);

			// Run model (one pass; with cam it also returns the features entering the pooling layer)
			const output = (cam?.model ?? model).predict(tensor);
			const [features, predictions] = Array.isArray(output) ? output : [null, output];

			// Prediction results
			const result = await predictions.data();
			console.log("Raw prediction results: ", result);

			// Interpret results
			const classIndex = Array.from(result).indexOf(Math.max(...Array.from(result)));
			const className = classNames[classIndex];
			setPrediction(`Predicted class: ${className}`);
			setKnownLabel(selectedSample?.label ?? null);
			setAnalysedUpload(!selectedSample);

			// Set Prediction Data
			setPredictionData({
				labels: classNames,
				values: Array.from(result)
			});

			// cam = relu(features . kernel[:, class]), scaled to 0..1 and resized to the 224x224 input
			const map = features && cam ? tf.tidy(() => {
				const raw = features.mul(cam.kernel.slice([0, classIndex], [-1, 1]).reshape([-1])).sum(-1, true).relu();
				const max = raw.max().dataSync()[0];
				return max > 0 ? tf.image.resizeBilinear(raw.div(max) as TF.Tensor4D, [224, 224]).dataSync() as Float32Array : undefined;
			}) : undefined;
			setHeatmap(map ?? null);

			// Reset model
			tensor.dispose();
			predictions.dispose();
			features?.dispose();

		} catch (error) {
			console.error("Error processing image", error);
			setPrediction("Error processing image");
			toast.error("Error processing image");
		} finally {
			setAnalyzing(false);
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
				{modelStatus === "idle" ? (
					<CardDescription className="pointer-fine:hidden">
						The model (about 54 MB) downloads only when you choose an image. After the first download it is kept on your device. It runs entirely in your browser, and your images never leave your device.
					</CardDescription>
				) : (
					<CardDescription>
						{modelStatus === "ready" ? "Model ready." : modelStatus === "loading" ? (
							<Progress value={progress} className="max-w-sm">
								<ProgressLabel>Loading model...</ProgressLabel>
								<ProgressValue />
							</Progress>
						) : "The model failed to load. Choose an image or click Analyze to try again."}
					</CardDescription>
				)}
			</CardHeader>
			<CardContent className="flex flex-col gap-6">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					{samples.length > 0 && (
						<div className="flex flex-col gap-2">
							<p className="text-sm font-medium">Try a sample scan</p>
							<div className="flex gap-2 overflow-x-auto p-1">
								{samples.map((sample, i) => (
									<button
										key={sample.src}
										type="button"
										onClick={() => handleSample(sample)}
										aria-label={`Sample scan ${i + 1}`}
										aria-pressed={selectedSample === sample}
										className="shrink-0 overflow-hidden rounded-lg border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary"
									>
										<NextImage src={sample.src} alt="" width={64} height={64} className="size-16 object-cover" />
									</button>
								))}
							</div>
							<p className="text-xs text-muted-foreground">
								Sample scans come from the &quot;<a href={dataset.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{dataset.title}</a>&quot; dataset by {dataset.author} on Kaggle, which this model was trained on.{" "}
								<span className="md:block">The dataset is shared under the{" "}
								<a href={dataset.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{dataset.license}</a>.</span>
							</p>
						</div>
					)}
					<div
						onDragEnter={(e) => { e.preventDefault(); dragDepth.current++; setDragging(true); }}
						onDragOver={(e) => e.preventDefault()}
						onDragLeave={() => { if (--dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } }}
						onDrop={handleDrop}
						className={`flex flex-col gap-3 rounded-xl border-2 border-dashed p-4 transition-colors ${dragging ? "border-primary bg-primary/5" : "border-border"}`}
					>
						<p className="flex items-center gap-2 text-sm text-muted-foreground">
							<UploadIcon className="size-4 shrink-0" />
							Drag and drop a scan here, or choose a file
						</p>
						<Input
							ref={fileInputRef}
							type="file"
							onChange={handleFileChange}
							accept="image/*"
							aria-label="MRI image"
							className="h-11 py-1.5 text-sm text-muted-foreground file:mr-3 file:h-7 file:cursor-pointer file:items-center file:rounded-md file:border file:border-border file:bg-secondary file:px-3 file:text-sm file:font-medium file:text-foreground hover:file:bg-secondary/80"
						/>
					</div>
					{previewUrl && (
						<div className="flex flex-col gap-3 sm:flex-row sm:items-start">
							<div className="relative self-start">
								{/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
								<img src={previewUrl} alt="Preview" className="block max-h-72 w-auto rounded-lg border" />
								{heatmap && (
									<canvas ref={canvasRef} width={224} height={224} aria-hidden hidden={!showHeatmap} className="pointer-events-none absolute inset-0 size-full rounded-lg" />
								)}
							</div>
							{heatmap && (
								<div className="flex min-w-0 max-w-prose flex-1 flex-col gap-2">
									<label className="flex items-center gap-2 self-start text-sm font-medium">
										<input type="checkbox" checked={showHeatmap} onChange={(e) => setShowHeatmap(e.target.checked)} className="size-4 accent-primary" />
										Show heatmap
									</label>
									<p className="text-xs text-muted-foreground">Highlighted areas influenced this prediction the most. This shows what the model looked at, not where a tumor is.</p>
								</div>
							)}
						</div>
					)}
					<div className="flex flex-wrap items-center gap-3">
						{/* The note opens on hover and keyboard focus only; touch screens rely on the card header. */}
						<HoverCard>
							<HoverCardTrigger
								render={<Button type="submit" size="lg" className="h-10 px-5" disabled={analyzing} />}
								aria-describedby="model-download-note"
							>
								{analyzing && <Loader2Icon className="animate-spin" />}
								Analyze Image
								<InfoIcon aria-hidden className="hidden pointer-fine:inline" />
							</HoverCardTrigger>
							<HoverCardContent id="model-download-note" align="start">The model is about 54 MB. It downloads the first time you analyze a scan and is kept on your device afterwards.</HoverCardContent>
						</HoverCard>
						{analyzing && modelStatus === "loading" && (
							<span className="text-sm text-muted-foreground">Waiting for the model to load...</span>
						)}
					</div>
				</form>

				{top && (
					<div className="flex flex-col gap-4">
						<div className="rounded-xl p-4" style={{ backgroundColor: highlight, color: ink }}>
							<p className="text-sm font-medium">{prediction}</p>
							<p className="text-3xl font-semibold tracking-tight">
								{top.name}{" "}
								<NumberFlow value={top.value} suffix="%" format={{ maximumFractionDigits: 1 }} />
							</p>
							{knownLabel && <p className="text-sm font-medium">Known label: {knownLabel}</p>}
						</div>
						{classInfo[top.name] && (
							<div className="flex flex-col gap-1">
								<p className="text-sm text-muted-foreground">
									<span className="font-medium text-foreground">About {top.name.toLowerCase()}:</span> {classInfo[top.name].text}
								</p>
								<p className="text-xs text-muted-foreground">
									Source:{" "}
									<a href={classInfo[top.name].url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
										{classInfo[top.name].source}
									</a>
								</p>
							</div>
						)}
						{analysedUpload && top.name !== "Normal" && Math.max(...predictionData!.values) >= adviseAbove && (
							<ScoreAdvice label={top.name} percent={top.value} />
						)}
						<ol aria-label="Top three predictions" className="flex flex-col gap-2">
							{chartData.slice(0, 3).map((d) => (
								<li key={d.name} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-3 text-sm">
									<span className="truncate font-medium">{d.name}</span>
									<div className="h-2 overflow-hidden rounded-full bg-muted">
										<div
											className={`h-full rounded-full ${d === top ? "" : "bg-primary/45"}`}
											style={{ width: `${d.value}%`, backgroundColor: d === top ? highlight : undefined }}
										/>
									</div>
									<span className="w-14 text-right tabular-nums text-muted-foreground">{d.value.toFixed(1)}%</span>
								</li>
							))}
						</ol>
						<details>
							<summary className="cursor-pointer text-sm font-medium">All 15 classes</summary>
							<ChartContainer
								config={{ value: { label: "Confidence (%)", color: "var(--primary)" } }}
								className="mt-3 aspect-auto h-115 w-full dark:[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground"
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
						</details>
					</div>
				)}
				{!top && prediction && <p className="text-sm text-muted-foreground">{prediction}</p>}

				<Alert>
					<InfoIcon />
					<AlertTitle>For reference only</AlertTitle>
					<AlertDescription>
						This tool is for learning and reference. It cannot diagnose or rule out a brain tumor. If you have concerns about your health or about a scan, talk to a doctor. Your images are never uploaded: all the analysis runs in your browser, on your own device.
					</AlertDescription>
				</Alert>
			</CardContent>
		</Card>
	);
};

export default TensorFlowJS;

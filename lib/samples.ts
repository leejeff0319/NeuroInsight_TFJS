// Sample scans offered under "Try a sample scan" on /approach/TensorFlow.
// To add one: put the image in public/samples/, then add an entry below with its
// path (e.g. "/samples/meningioma-1.png") and its true label. The label should be
// one of the model's class names (see classNames in components/TensorFlowJS.tsx).
// While this list is empty the sample row is not shown.
export type Sample = { src: string; label: string };

export const samples: Sample[] = [
	{ src: "/samples/scan-01.jpg", label: "Meningioma" },
	{ src: "/samples/scan-02.jpg", label: "Astrocytoma" },
	{ src: "/samples/scan-03.jpg", label: "Normal" },
	{ src: "/samples/scan-04.jpg", label: "Glioblastoma" },
	{ src: "/samples/scan-05.jpg", label: "Schwannoma" },
	{ src: "/samples/scan-06.jpg", label: "Oligodendroglioma" },
];

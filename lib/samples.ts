// Sample scans offered under "Try a sample scan" on /approach/TensorFlow.
// To add one: put the image in public/samples/, then add an entry below with its
// path (e.g. "/samples/meningioma-1.png") and its true label. The label should be
// one of the model's class names (classNames below).
// While this list is empty the sample row is not shown.
export type Sample = { src: string; label: string };

// The model's output classes, in output-index order (used by components/TensorFlowJS.tsx).
export const classNames = [
	"Astrocytoma",
	"Carcinoma",
	"Ependymoma",
	"Ganglioglioma",
	"Germinoma",
	"Glioblastoma",
	"Granuloma",
	"Medulloblastoma",
	"Meningioma",
	"Neurocytoma",
	"Oligodendroglioma",
	"Papilloma",
	"Schwannoma",
	"Tuberculoma",
	"Normal"
];

// Short cited description of each tumor class, shown under the prediction. "Normal" has none.
const CC = "Cleveland Clinic";
const NCI = "National Cancer Institute";
const AANS = { source: "American Association of Neurological Surgeons, Classification of Brain Tumors", url: "https://www.aans.org/patients/conditions-treatments/classification-of-brain-tumors/" };
export const classInfo: Record<string, { text: string; source: string; url: string }> = {
	Astrocytoma: { text: "A tumor that grows from star-shaped cells called astrocytes. It usually develops in the brain but can also develop in the spinal cord, and can be benign or malignant.", source: `${CC}, Astrocytoma`, url: "https://my.clevelandclinic.org/health/diseases/17863-astrocytoma" },
	Carcinoma: { text: "Cancer that begins in the skin or in tissues that line or cover internal organs.", source: `${NCI}, Dictionary of Cancer Terms`, url: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/carcinoma" },
	Ependymoma: { text: "A tumor that begins in the brain or spinal cord. It develops from ependymal cells and often occurs near the ventricles in the brain and the central canal of the spinal cord.", source: `${NCI}, Ependymoma`, url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/ependymoma" },
	Ganglioglioma: { text: "A rare type of brain tumor made up of a mixture of neuronal cells and glial cells. It is typically slow-growing and noncancerous, and is found most often in the temporal lobes.", source: `${CC}, Ganglioglioma`, url: "https://my.clevelandclinic.org/health/diseases/ganglioglioma" },
	Germinoma: { text: "A type of tumor that begins in germ cells (cells that form sperm or eggs). Germinomas occur most often in the brain and spinal cord.", source: `${NCI}, Dictionary of Cancer Terms`, url: "https://www.cancer.gov/publications/dictionaries/cancer-terms/def/germinoma" },
	Glioblastoma: { text: "A grade 4 brain tumor that starts in a type of glial cell called an astrocyte. Its cells grow and multiply quickly, and it invades surrounding healthy tissue.", source: `${CC}, Glioblastoma`, url: "https://my.clevelandclinic.org/health/diseases/17032-glioblastoma" },
	Granuloma: { text: "A tightly packed cluster of immune cells that forms a small lump, made by the immune system to wall off bacteria, a foreign object or something else it thought was harmful. Granulomas are not cancerous.", source: `${CC}, Granuloma`, url: "https://my.clevelandclinic.org/health/diseases/24597-granuloma" },
	Medulloblastoma: { text: "A tumor that begins in the brain or spinal cord, most commonly forming in the cerebellum, the bottom part of the brain at the back of the skull.", source: `${NCI}, Medulloblastoma`, url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/medulloblastoma" },
	Meningioma: { text: "A tumor that forms along the dura mater, the outermost layer of tissue that covers and protects the brain and spinal cord.", source: `${NCI}, Meningioma`, url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/meningioma" },
	Neurocytoma: { text: "A tumor that usually arises in the fluid sacs (ventricles) of the brain and often affects young or middle-aged adults. It is usually slow-growing and benign, though some may be malignant.", ...AANS },
	Oligodendroglioma: { text: "A tumor that begins in the brain or spinal cord, commonly found in the white matter and the cortex. Its cells resemble oligodendrocytes, cells that support and insulate nerve fibers.", source: `${NCI}, Oligodendroglioma`, url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/oligodendroglioma" },
	Papilloma: { text: "The dataset does not say which kind of papilloma. One kind found in the brain is the choroid plexus papilloma, a benign, slow-growing tumor of the structure that lines the brain's ventricles and makes cerebrospinal fluid.", source: `${NCI}, Choroid Plexus Tumors`, url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/choroid-plexus-tumors" },
	Schwannoma: { text: "A tumor that typically arises along a nerve, from the cells that normally insulate nerve cells. It is usually benign. Common locations include the nerves in the head, especially the balance nerve, and the spine.", ...AANS },
	Tuberculoma: { text: "A well-defined mass of tuberculous tissue that may occur in the cerebral hemispheres, cerebellum or brain stem. Several masses at once are common.", source: "National Library of Medicine, MedGen", url: "https://www.ncbi.nlm.nih.gov/medgen/39036" },
};

// The training dataset, credited under the samples as its licence asks.
export const dataset = {
	title: "Brain Tumor MRI Images 44 Classes",
	author: "Fernando Feltrin",
	url: "https://www.kaggle.com/datasets/fernando2rad/brain-tumor-mri-images-44c",
	license: "Community Data License Agreement - Sharing, Version 1.0",
	licenseUrl: "https://cdla.dev/sharing-1-0/",
};

export const samples: Sample[] = [
	{ src: "/samples/scan-01.jpg", label: "Meningioma" },
	{ src: "/samples/scan-02.jpg", label: "Astrocytoma" },
	{ src: "/samples/scan-03.jpg", label: "Normal" },
	{ src: "/samples/scan-04.jpg", label: "Glioblastoma" },
	{ src: "/samples/scan-05.jpg", label: "Schwannoma" },
	{ src: "/samples/scan-06.jpg", label: "Oligodendroglioma" },
];

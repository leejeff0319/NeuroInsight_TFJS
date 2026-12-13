// Training run and test-set results for the EfficientNetV2-B3 model (model_saved/1).

export type Epoch = { epoch: number; loss: number; acc: number; valLoss: number; valAcc: number; lr: number };

export const BEST_EPOCH = 13;

// [loss, acc %, val_loss, val_acc %, learning rate] per epoch, starting at epoch 1
const rows: [number, number, number, number, number][] = [
  [1.697, 47.67, 1.11533, 68.904, 0.001],
  [0.877, 73.598, 0.55692, 81.432, 0.001],
  [0.624, 80.854, 0.50479, 85.011, 0.001],
  [0.412, 87.441, 0.2821, 91.275, 0.001],
  [0.298, 91.488, 0.29681, 92.394, 0.001],
  [0.174, 95.227, 0.16361, 96.197, 0.0005],
  [0.106, 97.432, 0.12531, 96.868, 0.0005],
  [0.094, 97.684, 0.13656, 96.421, 0.0005],
  [0.073, 98.018, 0.10351, 96.644, 0.00025],
  [0.049, 98.939, 0.09713, 97.315, 0.00025],
  [0.04, 99.135, 0.08595, 97.763, 0.00025],
  [0.039, 98.939, 0.07894, 97.987, 0.00025],
  [0.033, 99.386, 0.07399, 98.658, 0.00025],
  [0.03, 99.47, 0.08224, 98.21, 0.00025],
  [0.028, 99.33, 0.08638, 97.763, 0.00013],
  [0.026, 99.33, 0.08138, 98.21, 0.00006],
];

export const epochs: Epoch[] = rows.map(([loss, acc, valLoss, valAcc, lr], i) => ({
  epoch: i + 1, loss, acc, valLoss, valAcc, lr,
}));

export const classes = [
  "Astrocytoma", "Carcinoma", "Ependymoma", "Ganglioglioma", "Germinoma",
  "Glioblastoma", "Granuloma", "Medulloblastoma", "Meningioma", "Neurocytoma",
  "Oligodendroglioma", "Papilloma", "Schwannoma", "Tuberculoma", "Normal",
] as const;

type ClassName = (typeof classes)[number];

const diagonal = [57, 25, 15, 6, 10, 21, 6, 13, 87, 45, 22, 23, 47, 14, 53];

// Every off-diagonal test result; all other off-diagonal cells are 0.
export const misclassified: { actual: ClassName; predicted: ClassName; count: number }[] = [
  { actual: "Astrocytoma", predicted: "Normal", count: 1 },
  { actual: "Granuloma", predicted: "Meningioma", count: 2 },
  { actual: "Neurocytoma", predicted: "Ganglioglioma", count: 1 },
];

// confusion[true][predicted], 448 test images in total
export const confusion: number[][] = classes.map((_, r) => classes.map((_, c) => (r === c ? diagonal[r] : 0)));
for (const { actual, predicted, count } of misclassified) {
  confusion[classes.indexOf(actual)][classes.indexOf(predicted)] = count;
}

export type ClassReport = { name: ClassName; precision: number; recall: number; f1: number; support: number };

export const report: ClassReport[] = [
  { name: "Astrocytoma", precision: 1, recall: 0.98, f1: 0.99, support: 58 },
  { name: "Carcinoma", precision: 1, recall: 1, f1: 1, support: 25 },
  { name: "Ependymoma", precision: 1, recall: 1, f1: 1, support: 15 },
  { name: "Ganglioglioma", precision: 0.86, recall: 1, f1: 0.92, support: 6 },
  { name: "Germinoma", precision: 1, recall: 1, f1: 1, support: 10 },
  { name: "Glioblastoma", precision: 1, recall: 1, f1: 1, support: 21 },
  { name: "Granuloma", precision: 1, recall: 0.75, f1: 0.86, support: 8 },
  { name: "Medulloblastoma", precision: 1, recall: 1, f1: 1, support: 13 },
  { name: "Meningioma", precision: 0.98, recall: 1, f1: 0.99, support: 87 },
  { name: "Neurocytoma", precision: 1, recall: 0.98, f1: 0.99, support: 46 },
  { name: "Oligodendroglioma", precision: 1, recall: 1, f1: 1, support: 22 },
  { name: "Papilloma", precision: 1, recall: 1, f1: 1, support: 23 },
  { name: "Schwannoma", precision: 1, recall: 1, f1: 1, support: 47 },
  { name: "Tuberculoma", precision: 1, recall: 1, f1: 1, support: 14 },
  { name: "Normal", precision: 0.98, recall: 1, f1: 0.99, support: 53 },
];

export const reportSummary = {
  accuracy: 0.99,
  macro: { precision: 0.99, recall: 0.98, f1: 0.98 },
  weighted: { precision: 0.99, recall: 0.99, f1: 0.99 },
  support: 448,
};

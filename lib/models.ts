export const models = [
  { id: "mri", name: "MRI Scan Classifier", description: "An EfficientNetV2-B3 model that sorts brain MRI scans into 15 classes. Runs entirely in your browser.", links: true,
    // Provisional: to be set from the retrained model's held-out test set once the data leakage is fixed.
    adviseAbove: 0.9 },
  { id: "symptoms", name: "Symptom Checker", description: "Planned: estimates how likely a brain tumor is from a list of symptoms.", links: false },
  { id: "ct", name: "CT Scan Classifier", description: "Planned: reads CT scans the way the MRI model reads MRI scans.", links: false },
];

// Edit this file to add items or set `done: true`; the page (/todo) is dev-only.

export const todo: {
  title: string;
  note?: string;
  items: { text: string; detail?: string; done?: boolean; priority?: "high" }[];
}[] = [
  {
    title: "Finish what is in flight",
    items: [
      {
        text: "Commit and push test-improvement/optimizations, then watch the first GitHub Actions run",
        detail: "If the hero tests are slow or flaky there, run the full suite only on pull requests or give them one retry in CI.",
      },
      { text: "Merge the speech-bubble and test-optimisation branches into main" },
      { text: "Save character.blend in Blender", detail: "The relaxed pose, the wave and the shoulder fix are still unsaved." },
      { text: "Drop the leftover git stash named autostash once the optimisation changes are committed" },
    ],
  },
  {
    title: "His story",
    note: "Goes in or near the About us section.",
    items: [
      { text: "Write a short \"His story\" passage in or near About us", priority: "high" },
      { text: "Say who the character is, in one line near the hero or in About us" },
      { text: "Confirm the two commented-out portrait facts (the tower he designed, his hometown) and add more fun facts" },
      {
        text: "Decide whether and how to include his symptoms before diagnosis",
        detail: "Private notes are kept outside this repo. Needs the family's consent, and a line telling readers to see a doctor about symptoms that worry them.",
      },
    ],
  },
  {
    title: "Fix what is wrong today",
    items: [
      {
        text: "Show correct tumor names in results",
        priority: "high",
        detail: "The classifier shows Ganglioma, Paplioma, Ependimoma and Meduloblastoma. Map them to Ganglioglioma, Papilloma, Ependymoma and Medulloblastoma for display without changing the model's class order.",
      },
      {
        text: "Re-source and re-word the statistics in \"The problem\" section",
        priority: "high",
        detail: "The text calls brain tumor the sixth most common malignancy, but the cited article is about missed head and neck cancers on imaging. Every figure needs a link to the exact page it came from.",
      },
      {
        text: "Double-check every other fact and figure on the site against its source",
        detail: "Includes the model facts table (accuracy, test images, epochs, training time) and the \"adult human brain\" wording for the 86 billion neurons study, which counted adult male brains.",
      },
    ],
  },
  {
    title: "Site structure",
    items: [
      {
        text: "Retire the old About, Approach, Code and Contact pages that duplicate the home page",
        detail: "Redirect their addresses to the matching home section so old links keep working.",
      },
      {
        text: "Give each model its own page under Models, holding how we built it and the model code",
        detail: "One page per model: the paper it follows, the architecture, how we built and trained it, our metrics, the code (key snippets plus a link to the full notebook on GitHub) and a live demo. The home page keeps a short summary that links there.",
      },
    ],
  },
  {
    title: "Models roadmap",
    note: "The most important work. Models are told apart by technique, not by library.",
    items: [
      {
        text: "Rebuild models from published papers",
        priority: "high",
        detail: "Find published papers, follow their model construction in our own implementation, link the paper, show our own metrics, and deploy our version on the site for visitors to use.",
      },
      {
        text: "Offer several models that differ by CNN and ML technique, not by library",
        detail: "Replaces the old TensorFlow / PyTorch / FastAI split. Using a different library does nothing; a different architecture or technique does.",
      },
      {
        text: "Refit the current TensorFlow model, which shows signs of overfitting",
        priority: "high",
        detail: "Test with sample scans it has never been trained on, so it stops giving 100% confidence answers.",
      },
      {
        text: "Publish new evidence and performance metrics for the refitted model",
        detail: "Results on held-out and outside images, per-class precision and recall, a confusion matrix, and how well its confidence matches reality. Then update the figures shown on the site.",
      },
    ],
  },
  {
    title: "Classifier experience",
    items: [
      { text: "Show the top three predictions with confidence bars" },
      { text: "Add a short, cited description of the predicted tumor type" },
      { text: "Add a heatmap showing which part of the scan drove the prediction (Grad-CAM)", detail: "The largest item here." },
      { text: "Cache the 54 MB model after the first download so return visits are instant" },
    ],
  },
  {
    title: "Hero polish",
    items: [
      { text: "Move the portrait and brain headings closer to the character, and tighten the title gap" },
      { text: "On phones, stop the speech bubble covering his chest" },
      { text: "Add a small hint that the speech bubble can be tapped for another message" },
      {
        text: "Check long messages on a phone and at tablet sizes after any bubble change",
        detail: "Keep brain facts under about 150 characters. At 1024 x 768 the Contact hotspot sits right against the stage dots.",
      },
    ],
  },
  {
    title: "Before sharing widely",
    items: [
      { text: "Check the dataset licence and credit the dataset on the site" },
      { text: "Add link previews: share image, description and favicon" },
      { text: "Performance pass on mid-range phones", detail: "The 3D character plus the classifier is a lot to load." },
      { text: "Accessibility pass with a screen reader and keyboard only" },
    ],
  },
];

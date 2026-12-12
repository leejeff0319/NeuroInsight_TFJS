// Real copy and figures for the home page, taken from the previous home page,
// app/(site)/about/page.tsx and app/(site)/approach/TensorFlow/page.tsx.

export const description =
  "NeuroQ runs a brain tumor classifier on MRI scans right in your browser. For reference only, not a tool of diagnosis.";

export const mission =
  "We are data scientists propelled by passion and personal experience. Brain Tumors often present with unknown etiology and generic symptoms, making them difficult to detect until it is too late. NeuroQ is our personal project, developed with the hope of preventing more cases of undetected brain tumors. This model is only for reference, and should NOT be used for diagnosis.";

export const elusiveness = [
  "Brain tumor is the sixth most common malignancy worldwide, in which about 450,000 individuals are known to die from each year. Physicians are known to have missed an opportunity to diagnose head and neck cancer on an earlier imaging exam in about 4% of cases. In about 70% of such misses, cancer was evident on prior CT or MRI and the physician overlooked it, while the other 30% were the result of misinterpretation.",
  "An early detection is crucial to improving outcomes. It is possible when patients often undergo head and neck imaging for various nonspecific symptoms, and present opportunity for intervention. Maybe with the help of AI, the number of misdiagnosis could go down even lower.",
];

export const stats = [
  { value: 450000, suffix: "", label: "deaths from brain tumor each year" },
  { value: 4, suffix: "%", label: "of cases missed on an earlier imaging exam" },
  { value: 70, suffix: "%", label: "of misses were evident on prior CT or MRI but overlooked" },
  { value: 30, suffix: "%", label: "of misses were the result of misinterpretation" },
];

export const statsSource = {
  label: "Canadian Association of Radiologists Journal",
  href: "https://radiologybusiness.com/topics/care-delivery/healthcare-quality/radiologist-missed-head-and-neck-cancer-imaging",
};

export const facts = [
  ["Architecture", "EfficientNetV2-B3"],
  ["Classes", "15"],
  ["Input", "224 x 224"],
  ["Test accuracy", "99%"],
  ["Test images", "448"],
  ["Best epoch", "13 of 16"],
  ["Training time", "8 min 12 s"],
  ["Model size", "~54 MB"],
] as const;

export const teamIntro =
  "We are twin brothers who are led by passion and curiosity for data science and machine learning. We came up with an idea to build a machine learning model that is interactive and also useful. After some thinking, we both decided that we should come up with ML models that can detect brain tumors in MRI scans as an effort to minimize misdiagnosis.";

export const team = [
  {
    name: "Jeff Lee",
    photo: { src: "/AboutJeff.JPEG", width: 1170, height: 1552, alt: "Portrait of Jeff Lee" },
    bio: "Hi, my name is Jeff, and I am currently a research assistant at Boston Children's Hospital. I graduated from Vanderbilt University with a Chemistry major, but decided to explore the field of Machine Learning with my brother after finding out all the possibilities and ease of accessibility.",
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/jeffyoungjaelee/" },
      { label: "GitHub", href: "https://github.com/leejeff0319" },
    ],
  },
  {
    name: "Sean Lee",
    photo: { src: "/Sean_ppf.png", width: 2316, height: 3088, alt: "Portrait of Sean Lee" },
    bio: "Hello, my name is Sean, and I am currently studying Data Science at UC Irvine. I was initially studying Physics for the first 3 years of university, but decided quickly to switch my major to data science after I fell in love with its never-ending possibilities and practicality in today's world led by data.",
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/seanlee319/" },
      { label: "GitHub", href: "https://github.com/seanlee319" },
    ],
  },
];

// Brain regions in the hero's third stage. x and y are percentages of the 4:5 stage frame.
export const hotspots = [
  { id: "problem", label: "The problem", x: 35, y: 49 },
  { id: "try", label: "Try a scan", x: 33, y: 30 },
  { id: "performance", label: "How it performs", x: 64, y: 39 },
  { id: "about", label: "About us", x: 67, y: 58 },
  { id: "contact", label: "Contact", x: 40, y: 68 },
] as const;

export type HotspotId = (typeof hotspots)[number]["id"];

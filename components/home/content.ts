// The hero character's speech bubble, one list per stage: greetings (body), portraitFacts (portrait)
// and brainFacts (brain). Add a line to a list to add a message. One message per stage is picked at
// random on each page load and stays the same for that visit until a click on the bubble shows another
// message from the same list; an empty list shows no bubble there.

export const name = "Yonghyun Lee";

// The hero's stage dots, per stage.
export const stageDots = { body: "Welcome", portrait: "About me", brain: "Explore" };

// To add another greeting, add a line such as: `Hi there. I am ${name}.`,
export const greetings = [`Hello, nice to meet you. My name is ${name}.`];

// Fun facts about him, plain text. Commented-out lines are waiting for the owner to confirm them.
export const portraitFacts = [
  "I like to read and play golf with my friends in my free time.",
  "My favorite dish is the beef tartare.",
  // "I am an architect, and one of my biggest works include the {tower name}",
  // "I was born in {hometown}",
  "I have a loving wife, twin sons, and twin nephews!",
];

// Every brain fact must cite the exact page it came from and say no more than that page says; verify it
// there before adding.
export const brainFacts = [
  {
    text: "Did you know? Researchers counted about 86 billion neurons in the adult male human brain.",
    source: "Azevedo et al., Journal of Comparative Neurology (2009)",
    url: "https://pubmed.ncbi.nlm.nih.gov/19226510/",
  },
  {
    text: "Fun fact: Only about 19% of the brain's neurons are in the cerebral cortex, even though the cortex makes up about 82% of the brain's mass.",
    source: "Azevedo et al., Journal of Comparative Neurology (2009)",
    url: "https://pubmed.ncbi.nlm.nih.gov/19226510/",
  },
  {
    text: "Fun fact: Astrocytes are star-shaped brain cells that help keep nerve cells healthy.",
    source: "National Cancer Institute, Adult Central Nervous System Tumors Treatment (PDQ), Patient Version",
    url: "https://www.cancer.gov/types/brain/patient/adult-brain-treatment-pdq",
  },
  {
    text: "Did you know? There are more than 100 distinct types of primary brain tumors.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Here is some good news: Approximately 74% of all brain tumors are benign.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "More than 1.3 million Americans are estimated to be living with a primary brain tumor.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Brain tumor fact: The median age at diagnosis for a primary brain tumor is 62 years.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Brain tumors are the most commonly diagnosed solid cancer in children ages 0 to 14.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Did you know? The five-year relative survival rate for all primary brain tumors is 75.8%.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Here is why research matters: Only a few treatments have ever been approved for the more than 100 types of brain tumors.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Did you know? Metastatic brain tumors, which start in another part of the body and spread to the brain, are more common than primary brain tumors.",
    source: "National Cancer Institute, Adult Central Nervous System Tumors Treatment (PDQ), Patient Version",
    url: "https://www.cancer.gov/types/brain/patient/adult-brain-treatment-pdq",
  },
  {
    text: "Did you know? Meningiomas are the most common primary non-malignant brain tumor.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Meningiomas arise from meningeal cells, so they tend to occur along the surface of the brain.",
    source: "National Cancer Institute, Meningioma",
    url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/meningioma",
  },
  {
    text: "Brain tumor fact: Grade 1 meningiomas are more common in females, but grades 2 and 3 occur more often in males.",
    source: "National Cancer Institute, Meningioma",
    url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/meningioma",
  },
  {
    text: "Did you know? Pituitary adenomas are benign tumors on the pituitary gland, and they make up 10% to 15% of all tumors that develop within the skull.",
    source: "Cleveland Clinic, Pituitary Adenomas",
    url: "https://my.clevelandclinic.org/health/diseases/15328-pituitary-adenomas",
  },
  {
    text: "A vestibular schwannoma is a benign, usually slow-growing tumor that develops from the balance and hearing nerves supplying the inner ear.",
    source: "National Institute on Deafness and Other Communication Disorders, Vestibular Schwannoma",
    url: "https://www.nidcd.nih.gov/health/vestibular-schwannoma-acoustic-neuroma-and-neurofibromatosis",
  },
  {
    text: "Brain tumor fact: Astrocytoma is the most common glioma.",
    source: "Cleveland Clinic, Astrocytoma",
    url: "https://my.clevelandclinic.org/health/diseases/17863-astrocytoma",
  },
  {
    text: "Medulloblastomas most commonly form in the cerebellum, the bottom part of the brain located at the back of the skull.",
    source: "National Cancer Institute, Medulloblastoma",
    url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/medulloblastoma",
  },
  {
    text: "Did you know? Seventy percent of medulloblastoma cases occur in children and 30 percent occur in adults.",
    source: "National Cancer Institute, Medulloblastoma",
    url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/medulloblastoma",
  },
  {
    text: "Ependymomas often occur near the ventricles in the brain and the central canal of the spinal cord.",
    source: "National Cancer Institute, Ependymoma",
    url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/ependymoma",
  },
  {
    text: "What is in a name? Oligodendrogliomas are called that because their cells resemble oligodendrocytes, a type of brain cell.",
    source: "National Cancer Institute, Oligodendroglioma",
    url: "https://www.cancer.gov/rare-brain-spine-tumor/tumors/oligodendroglioma",
  },
  {
    text: "Glioblastoma is the most commonly occurring primary malignant brain tumor, accounting for 13.7% of all tumors and 52.2% of all malignant tumors.",
    source: "National Brain Tumor Society, Brain Tumor Facts",
    url: "https://braintumor.org/brain-tumors/about-brain-tumors/brain-tumor-facts/",
  },
  {
    text: "Did you know? Glioblastoma is a brain tumor that starts in glial cells called astrocytes.",
    source: "Cleveland Clinic, Glioblastoma (GBM)",
    url: "https://my.clevelandclinic.org/health/diseases/17032-glioblastoma",
  },
  {
    text: "Glioblastomas are grade 4 gliomas, the highest grade, which means they are the fastest-growing glioma.",
    source: "Cleveland Clinic, Glioblastoma (GBM)",
    url: "https://my.clevelandclinic.org/health/diseases/17032-glioblastoma",
  },
  {
    text: "Brain tumor fact: Glioblastoma most often affects people ages 45 to 70, and the average age at diagnosis is 64.",
    source: "Cleveland Clinic, Glioblastoma (GBM)",
    url: "https://my.clevelandclinic.org/health/diseases/17032-glioblastoma",
  },
  {
    text: "Glioblastoma invades nearby brain tissue, but generally does not spread to distant organs.",
    source: "American Association of Neurological Surgeons, Glioblastoma Multiforme",
    url: "https://www.aans.org/patients/conditions-treatments/glioblastoma-multiforme/",
  },
];

export type BrainFact = (typeof brainFacts)[number];

// Real copy and figures for the home page, taken from the previous home page,
// the old About page and app/(site)/approach/TensorFlow/page.tsx.

export const description =
  "NeuroQ is a set of tools that run in your browser, made in the hope that fewer brain tumors go undetected. For reference only, not a diagnosis.";

export const mission =
  "We are data scientists propelled by passion and personal experience. Brain Tumors often present with unknown etiology and generic symptoms, making them difficult to detect until it is too late. NeuroQ is our personal project, developed with the hope of preventing more cases of undetected brain tumors. These tools are for reference only and cannot diagnose a brain tumor.";

export const elusiveness = [
  "Each year about 324,000 people worldwide are diagnosed with a brain or central nervous system cancer, and about 249,000 die from one. It ranks 19th among cancers by new cases but 11th by deaths.",
  "Part of the reason is that the early signs are easy to miss. Common symptoms such as headaches, seizures and fatigue are often caused by other conditions. In a UK survey of more than 1,000 people affected by a brain tumour, 31% had seen a healthcare professional five or more times before they were diagnosed.",
  "Earlier detection gives patients and doctors more options. We built NeuroQ to explore whether AI can help flag a scan that deserves a closer look.",
];

const IARC = {
  label: "WHO IARC Global Cancer Observatory, Brain and CNS fact sheet",
  href: "https://gco.iarc.who.int/media/globocan/factsheets/cancers/31-brain-central-nervous-system-fact-sheet.pdf",
};
const BTC = {
  label: "The Brain Tumour Charity, Finding Myself in Your Hands",
  href: "https://www.thebraintumourcharity.org/about-us/our-publications/finding-myself/",
};

export const stats = [
  { value: 324095, suffix: "", label: "new cases worldwide each year", source: IARC },
  { value: 248964, suffix: "", label: "deaths worldwide each year", source: IARC },
  { value: 11, suffix: "th", label: "leading cause of cancer death", source: IARC },
  { value: 31, suffix: "%", label: "saw a professional 5+ times before diagnosis", source: BTC },
];

export const problemSources = [
  IARC,
  BTC,
  { label: "Cancer Research UK, Brain tumour symptoms", href: "https://www.cancerresearchuk.org/about-cancer/brain-tumours/symptoms" },
  { label: "National Brain Tumor Society, Signs and Symptoms", href: "https://braintumor.org/brain-tumors/diagnosis-treatment/signs-symptoms/" },
];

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

export const dedication = `The character who greets you at the top of this page is our father, Yonghyun Lee, who passed away from glioblastoma in 2024. NeuroQ is dedicated to him.`;

export const team = [
  {
    name: "Jeff Lee",
    photo: { src: "/JeffLee_about.jpg", width: 3426, height: 3768, alt: "Portrait of Jeff Lee" },
    bio: "Hi, I'm Jeff. I'm a software engineer, and before that I was a research assistant at Boston Children's Hospital. I studied Chemistry at Vanderbilt University, then moved into machine learning with my brother once I saw how much was possible and how open the field is to anyone willing to learn. I'm now working on my Master's in Machine Learning at Georgia Tech.",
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

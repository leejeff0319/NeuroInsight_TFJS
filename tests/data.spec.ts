import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { BEST_EPOCH, classes, confusion, epochs, report, reportSummary } from "../lib/trainingResults";
import { classInfo, classNames, dataset, samples } from "../lib/samples";
import { brainFacts, greetings, name, portraitFacts } from "../components/home/content";
import type { TodoGroup } from "../app/(site)/todo/actions";
import { models } from "../lib/models";

// Data checks without a browser (desktop project only).
const publicDir = path.join(__dirname, "..", "public");

test("the live model has a hospital-advice threshold between 0.5 and 1, and planned models have none", () => {
  for (const m of models) {
    if (m.id === "mri") {
      expect(m.adviseAbove).toBeGreaterThan(0.5);
      expect(m.adviseAbove).toBeLessThan(1);
    } else {
      expect(m.adviseAbove, m.id).toBeUndefined();
    }
  }
});

test("confusion matrix is 15x15, sums to 448, and its rows match the report's support", () => {
  expect(confusion).toHaveLength(15);
  for (const row of confusion) expect(row).toHaveLength(15);
  const total = confusion.flat().reduce((a, b) => a + b, 0);
  expect(total).toBe(448);
  expect(reportSummary.support).toBe(448);
  expect(report.map((r) => r.name)).toEqual([...classes]);
  confusion.forEach((row, i) => {
    expect(row.reduce((a, b) => a + b, 0), classes[i]).toBe(report[i].support);
  });
  const correct = confusion.reduce((sum, row, i) => sum + row[i], 0);
  expect(Math.round((correct / total) * 100) / 100).toBe(reportSummary.accuracy);
});

test("training history has 16 epochs in order and the best epoch has the top validation accuracy", () => {
  expect(epochs.map((e) => e.epoch)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  const best = Math.max(...epochs.map((e) => e.valAcc));
  expect(BEST_EPOCH).toBe(13);
  expect(epochs[BEST_EPOCH - 1].valAcc).toBe(best);
});

test("six sample scans exist in public/samples and are labelled with model classes", () => {
  expect(samples).toHaveLength(6);
  expect(classNames).toHaveLength(15);
  for (const s of samples) {
    expect(existsSync(path.join(publicDir, s.src)), s.src).toBe(true);
    expect(classNames, s.src).toContain(s.label);
  }
});

test("the training dataset credit has a title, author, licence name and https links", () => {
  for (const text of [dataset.title, dataset.author, dataset.license]) expect(text.trim()).not.toBe("");
  for (const url of [dataset.url, dataset.licenseUrl]) expect(new URL(url).protocol, url).toBe("https:");
});

test("class names are spelled correctly, unique, end with Normal, and match the results tables", () => {
  expect(new Set(classNames).size).toBe(15);
  expect(classNames.at(-1)).toBe("Normal");
  expect(classNames).toEqual([...classes]);
  for (const typo of ["Ependimoma", "Ganglioma", "Meduloblastoma", "Paplioma"]) {
    expect([...classNames, ...classes], typo).not.toContain(typo);
  }
});

test("every tumor class has a short cited description and Normal has none", () => {
  expect(Object.keys(classInfo).sort()).toEqual(classNames.filter((c) => c !== "Normal").sort());
  expect(classInfo).not.toHaveProperty("Normal");
  for (const [name, info] of Object.entries(classInfo)) {
    expect(info.text.trim(), name).not.toBe("");
    expect(info.text.length, name).toBeLessThanOrEqual(260);
    expect(info.source.trim(), name).not.toBe("");
    expect(info.url.startsWith("https://"), name).toBe(true);
  }
});

test("the hero character GLB has Idle and Wave animations, both eyes and the five brain regions", () => {
  const glb = readFileSync(path.join(publicDir, "hero/character.glb"));
  expect(glb.toString("ascii", 0, 4)).toBe("glTF");
  // First chunk: length (uint32), type "JSON", then the JSON itself.
  const length = glb.readUInt32LE(12);
  expect(glb.toString("ascii", 16, 20)).toBe("JSON");
  const json = JSON.parse(glb.toString("utf8", 20, 20 + length)) as { animations: { name: string }[]; nodes: { name?: string }[] };
  expect(json.animations.map((a) => a.name)).toEqual(expect.arrayContaining(["Idle", "Wave"]));
  const nodes = json.nodes.map((n) => n.name);
  for (const name of ["Eye_L", "Eye_R", "Brain_Frontal", "Brain_Parietal", "Brain_Temporal", "Brain_Occipital", "Brain_Cerebellum"]) {
    expect(nodes, name).toContain(name);
  }
});

test("speech bubble texts load with the character's name, portrait facts, and brain facts each citing an https source", () => {
  expect(greetings.length).toBeGreaterThan(0);
  for (const text of [...greetings, ...portraitFacts]) expect(text.trim()).not.toBe("");
  expect(greetings.some((g) => g.includes(name))).toBe(true);
  expect(brainFacts.length).toBeGreaterThan(0);
  for (const f of brainFacts) {
    expect(f.text.trim(), f.text).not.toBe("");
    expect(f.source.trim(), f.text).not.toBe("");
    expect(new URL(f.url).protocol, f.text).toBe("https:");
  }
});

test("the to-do data file loads and is well formed", () => {
  const todo = JSON.parse(readFileSync(path.join(__dirname, "..", "lib", "todo.json"), "utf8")) as TodoGroup[];
  expect(todo.length).toBeGreaterThan(0);
  for (const group of todo) {
    expect(group.title.trim()).not.toBe("");
    expect(group.items.length, group.title).toBeGreaterThan(0);
    for (const item of group.items) {
      expect(item.text.trim(), group.title).not.toBe("");
      if ("done" in item) expect(typeof item.done, item.text).toBe("boolean");
      if ("priority" in item) expect(item.priority, item.text).toBe("high");
    }
  }
});

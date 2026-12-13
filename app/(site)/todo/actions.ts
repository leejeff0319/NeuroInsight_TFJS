"use server";

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { refresh } from "next/cache";

export type TodoGroup = {
  title: string;
  note?: string;
  items: { text: string; detail?: string; done?: boolean; priority?: "high" }[];
};

// Dev-only: flips one item's `done` in lib/todo.json.
export async function toggle(groupIndex: number, itemIndex: number) {
  if (process.env.NODE_ENV === "production") throw new Error("Not available");
  const file = path.join(process.cwd(), "lib", "todo.json");
  const todo: TodoGroup[] = JSON.parse(await readFile(file, "utf8"));
  const item = Number.isInteger(groupIndex) && Number.isInteger(itemIndex) ? todo[groupIndex]?.items[itemIndex] : undefined;
  if (!item) throw new Error("No such item");
  if (item.done) delete item.done;
  else item.done = true;
  await writeFile(file,JSON.stringify(todo, null, 2) + "\n");
  refresh();
}

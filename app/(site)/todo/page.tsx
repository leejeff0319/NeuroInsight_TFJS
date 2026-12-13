import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Square, SquareCheck } from "lucide-react";
import PageShell from "@/components/PageShell";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toggle, type TodoGroup } from "./actions";

export const metadata: Metadata = { title: "To do", robots: { index: false } };

export default async function Todo() {
  if (process.env.NODE_ENV === "production") notFound();
  await connection();
  const todo: TodoGroup[] = JSON.parse(await readFile(path.join(process.cwd(), "lib", "todo.json"), "utf8"));
  return (
    <PageShell title="To do">
      <p className="-mt-4 text-sm text-muted-foreground">
        Temporary working list. Only visible on the dev server. Ticks are saved to lib/todo.json.
      </p>
      {todo.map((group, gi) => (
        <section key={group.title} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="font-heading text-xl font-semibold">{group.title}</h2>
            <span className="text-sm text-muted-foreground">
              {group.items.filter((item) => item.done).length} of {group.items.length} done
            </span>
          </div>
          {group.note && <p className="text-sm text-muted-foreground">{group.note}</p>}
          <ul className="flex flex-col gap-3">
            {group.items.map((item, ii) => {
              const Icon = item.done ? SquareCheck : Square;
              return (
                <li key={item.text} className={cn("flex gap-3", item.done && "text-muted-foreground")}>
                  <form action={toggle.bind(null, gi, ii)} className="shrink-0">
                    <button
                      type="submit"
                      aria-pressed={!!item.done}
                      aria-label={`${item.done ? "Mark not done" : "Mark done"}: ${item.text}`}
                      className="-mx-0.5 flex size-6 cursor-pointer items-center justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Icon className="size-5" aria-hidden />
                    </button>
                  </form>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className={cn(item.done && "line-through")}>
                      {item.text}
                      {item.priority === "high" && (
                        <Badge variant="destructive" className="ml-2 align-middle">High priority</Badge>
                      )}
                    </p>
                    {item.detail && <p className="text-sm text-muted-foreground">{item.detail}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </PageShell>
  );
}

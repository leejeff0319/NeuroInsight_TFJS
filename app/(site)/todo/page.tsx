import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Square, SquareCheck } from "lucide-react";
import PageShell from "@/components/PageShell";
import { Badge } from "@/components/ui/badge";
import { todo } from "@/lib/todo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "To do", robots: { index: false } };

export default function Todo() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <PageShell title="To do">
      <p className="-mt-4 text-sm text-muted-foreground">Temporary working list. Only visible on the dev server.</p>
      {todo.map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="font-heading text-xl font-semibold">{group.title}</h2>
            <span className="text-sm text-muted-foreground">
              {group.items.filter((item) => item.done).length} of {group.items.length} done
            </span>
          </div>
          {group.note && <p className="text-sm text-muted-foreground">{group.note}</p>}
          <ul className="flex flex-col gap-3">
            {group.items.map((item) => {
              const Icon = item.done ? SquareCheck : Square;
              return (
                <li key={item.text} className={cn("flex gap-3", item.done && "text-muted-foreground")}>
                  <Icon className="mt-0.5 size-5 shrink-0" aria-label={item.done ? "Done" : "Not done"} />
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

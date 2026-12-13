"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const noop = () => () => {};

// Icons swap in CSS, so server and client render the same markup; aria-pressed is set only once
// mounted (the theme is known on the client only), so it causes no hydration mismatch.
export default function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme();
    const mounted = useSyncExternalStore(noop, () => true, () => false);
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Toggle dark mode"
            aria-pressed={mounted ? resolvedTheme === "dark" : undefined}
            className={className}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
            <SunIcon className="dark:hidden" />
            <MoonIcon className="hidden dark:block" />
        </Button>
    );
}

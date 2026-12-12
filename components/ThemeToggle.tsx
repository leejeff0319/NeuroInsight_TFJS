"use client";

import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

// Icons swap in CSS, so server and client render the same markup.
export default function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme();
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Toggle dark mode"
            className={className}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
            <SunIcon className="dark:hidden" />
            <MoonIcon className="hidden dark:block" />
        </Button>
    );
}

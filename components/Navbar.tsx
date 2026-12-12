"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/ui/drawer";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
    { href: "/about", label: "About" },
    { href: "/models", label: "Models" },
    { href: "/approach", label: "Our Approach" },
    { href: "/code", label: "Code" },
    { href: "/contact", label: "Contact Us" },
];

const Navbar = () => {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    const navLinks = (className: string) =>
        links.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
                <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                        buttonVariants({ variant: "ghost" }),
                        "text-sm text-muted-foreground",
                        active && "bg-secondary text-foreground",
                        className
                    )}
                >
                    {label}
                </Link>
            );
        });

    return (
        <header className="sticky top-3 z-50 mt-3 px-3">
            <nav className="mx-auto flex h-12 max-w-5xl items-center justify-between rounded-full border bg-background/70 pr-2 pl-3 shadow-sm backdrop-blur sm:pl-4">
                <Link href="/" className="flex items-center gap-2 rounded-full">
                    <Image
                        src="/brain_logo.jpg"
                        width={28}
                        height={28}
                        alt=""
                        className="rounded-full"
                    />
                    <span className="font-heading text-lg font-semibold tracking-tight">NeuroQ</span>
                </Link>

                <div className="hidden items-center gap-1 md:flex">
                    {navLinks("h-8 rounded-full px-3")}
                    <ThemeToggle />
                </div>

                <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
                    <DrawerTrigger
                        aria-label="Open menu"
                        className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "size-10 rounded-full md:hidden")}
                    >
                        <MenuIcon />
                    </DrawerTrigger>
                    <DrawerContent>
                        <div className="flex flex-col gap-2 p-4">
                            <DrawerHeader className="px-0 pt-0 pb-2 text-left">
                                <DrawerTitle>NeuroQ</DrawerTitle>
                            </DrawerHeader>
                            {navLinks("h-11 justify-start px-3 text-base")}
                            <ThemeToggle className="size-11 self-start" />
                        </div>
                    </DrawerContent>
                </Drawer>
            </nav>
        </header>
    );
};

export default Navbar;

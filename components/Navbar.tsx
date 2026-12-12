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
    { href: "/approach", label: "Our Approach" },
    { href: "/code", label: "Code" },
    { href: "/papers", label: "Papers" },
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
        <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
            <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                <Link href="/" className="flex items-center gap-3 rounded-lg">
                    <Image
                        src="/brain_logo.jpg"
                        width={40}
                        height={40}
                        alt="logo of the website"
                        className="rounded-lg"
                    />
                    <span className="text-xl font-semibold tracking-tight">NeuroQ</span>
                </Link>

                <div className="hidden items-center gap-1 md:flex">
                    {navLinks("h-9 px-3")}
                    <ThemeToggle />
                </div>

                <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
                    <DrawerTrigger
                        aria-label="Open menu"
                        className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "md:hidden")}
                    >
                        <MenuIcon />
                    </DrawerTrigger>
                    <DrawerContent>
                        <div className="flex flex-col gap-2 p-4">
                            <DrawerHeader className="px-0 pt-0 pb-2 text-left">
                                <DrawerTitle>NeuroQ</DrawerTitle>
                            </DrawerHeader>
                            {navLinks("h-11 justify-start px-3 text-base")}
                            <ThemeToggle className="self-start" />
                        </div>
                    </DrawerContent>
                </Drawer>
            </nav>
        </header>
    );
};

export default Navbar;

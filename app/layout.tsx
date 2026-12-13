import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-heading" });

const description =
  "NeuroQ is a set of tools that run in your browser, made in the hope that fewer brain tumors go undetected. For reference only, not a diagnosis.";

// Share image, icons and twitter:image come from app/opengraph-image.tsx, app/icon.png and app/apple-icon.png.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://neuroq.vercel.app"),
  title: { default: "NeuroQ", template: "%s | NeuroQ" },
  description,
  openGraph: { title: "NeuroQ", description, url: "/", siteName: "NeuroQ", locale: "en_US", type: "website" },
  twitter: { card: "summary_large_image", title: "NeuroQ", description },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col antialiased dark:bg-fixed dark:bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,var(--glow),transparent),linear-gradient(to_bottom,var(--background),var(--gradient-to))]">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
          <Toaster />
        </ThemeProvider>
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}

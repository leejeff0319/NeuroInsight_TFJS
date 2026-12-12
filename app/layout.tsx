import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-heading" });

const description =
  "NeuroQ runs a brain tumor classifier on MRI scans right in your browser. For reference only, not a tool of diagnosis.";
const previewImage = { url: "/550.png", width: 1749, height: 550, alt: "MRI scanner" };

export const metadata: Metadata = {
  title: "NeuroQ",
  description,
  icons: { icon: "/brain_logo.jpg", apple: "/brain_logo.jpg" },
  openGraph: { title: "NeuroQ", description, siteName: "NeuroQ", type: "website", images: [previewImage] },
  twitter: { card: "summary_large_image", title: "NeuroQ", description, images: [previewImage] },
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
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

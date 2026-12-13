import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Light-theme tokens from app/globals.css, as hex (Satori does not read CSS variables).
const background = "#f7f5fc";
const foreground = "#221f3d";
const primary = "#6c63d9";
const muted = "#5e5a80";

export const alt = "NeuroQ: tools for noticing sooner";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Custom fonts replace next/og's default font, so the body font (Inter) is loaded too.
const [fraunces, inter] = await Promise.all(
  ["Fraunces-SemiBold.ttf", "Inter-Regular.ttf"].map((f) => readFile(join(process.cwd(), "assets", f))),
);

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          background,
          color: foreground,
          fontFamily: "Inter",
        }}
      >
        <div style={{ fontSize: 32, color: primary }}>Tools for noticing sooner</div>
        <div style={{ fontFamily: "Fraunces", fontSize: 176, lineHeight: 1.1, marginTop: 8 }}>NeuroQ</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 30, lineHeight: 1.4, color: muted, marginTop: 24 }}>
          <div>Made in the hope that fewer brain tumors go undetected.</div>
          <div>For reference only, not a diagnosis.</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Fraunces", data: fraunces, style: "normal", weight: 600 },
        { name: "Inter", data: inter, style: "normal", weight: 400 },
      ],
    },
  );
}

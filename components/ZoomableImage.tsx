"use client";

import Image from "next/image";
import { cn } from "cn";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Props = { src: string; width: number; height: number; alt: string; className?: string };

// Thumbnail button (takes the old <Image> className, so layout is unchanged) that opens the image enlarged.
// On phones the dialog body scrolls so the image can be panned at up to its natural width.
export default function ZoomableImage({ src, width, height, alt, className }: Props) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={`Enlarge image: ${alt}`}
        className={cn("block cursor-zoom-in overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      >
        <Image src={src} width={width} height={height} alt={alt} className="h-auto w-full" />
      </DialogTrigger>
      <DialogContent className="w-max max-w-[95vw] gap-0 p-2 pt-11 sm:max-w-[95vw]">
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <div className="max-h-[calc(90dvh-3.25rem)] max-w-full overflow-auto rounded-lg">
          <Image
            src={src}
            width={width}
            height={height}
            alt={alt}
            className="h-auto max-w-[250vw] object-contain sm:max-h-[calc(90dvh-3.25rem)] sm:w-auto sm:max-w-full"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

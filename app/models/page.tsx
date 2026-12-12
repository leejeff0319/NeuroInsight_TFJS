import Image from "next/image";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { models } from "@/lib/models";

export default function Models() {
  return (
    <PageShell title="Models">
      <div className="grid gap-6 md:grid-cols-3">
        {models.map((model) => (
          <Card key={model.name}>
            <div className="flex h-36 items-center justify-center bg-white px-6">
              <Image src={model.src} width={model.width} height={model.height} alt={model.alt} className="max-h-24 w-auto object-contain" />
            </div>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-lg">
                {model.name}
                {!model.links && <Badge variant="secondary" className="font-sans">Coming soon</Badge>}
              </CardTitle>
              {model.links && (
                <CardDescription>
                  EfficientNetV2-B3 fine-tuned on brain MRI scans across 15 classes. Runs entirely in your browser.
                </CardDescription>
              )}
            </CardHeader>
            {model.links && (
              <CardFooter className="flex-wrap gap-2">
                <Link href="/approach/TensorFlow" className={buttonVariants()}>Try the model</Link>
                <Link href="/code/TensorFlow" className={buttonVariants({ variant: "outline" })}>View the code</Link>
              </CardFooter>
            )}
          </Card>
        ))}
      </div>
    </PageShell>
  );
}

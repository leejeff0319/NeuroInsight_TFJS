import Image from "next/image";
import Link from "next/link";
import { SiTensorflow, SiPytorch } from "react-icons/si";
import { MousePointerClickIcon } from "lucide-react";
import PageShell from "@/components/PageShell";
import ZoomableImage from "@/components/ZoomableImage";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <PageShell title="Our Code">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Source Codes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-base leading-relaxed">
          <p> This section contains the source codes we used to train the models.
            We decided to omit functions from the page as it would be too verbose and irrelevant to understanding the overall training process. However, if you wish to
            take a look at the source code for the functions we used, please feel free to hover over each of them. This will bring up the source code of the function and
            call back functions if you wish to take a look into them as well.</p>
          <ZoomableImage src="/overlay_example_resized.PNG" width={1005} height={349} alt="Notebook code with a hover overlay showing the source of the split_data function" className="h-auto w-full rounded-lg border" />
        </CardContent>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* TensorFlow */}
        <Link href="/code/TensorFlow" className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full transition-shadow group-hover:shadow-md group-hover:ring-primary/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <SiTensorflow className="size-5 text-primary" /> TF CNN Model Code
              </CardTitle>
              <CardDescription>
                <MousePointerClickIcon className="size-4 text-foreground" />
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <h3 className="font-semibold">TensorFlow- EfficientNetV2B3</h3>
              <p className="text-muted-foreground">A deep learning model trained via transfer learning with a pretrained model. The EfficientNetV2B3 model was transferred and
                trained over 20 epochs and through several additional convolutional neural network layers on 500+ images of brain MRI.
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* PyTorch */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <SiPytorch className="size-5 text-muted-foreground" /> PyTorch CNN Model Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">Coming soon</Badge>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}

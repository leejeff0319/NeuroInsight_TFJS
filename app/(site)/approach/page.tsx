import Link from "next/link";
import { SiTensorflow, SiPytorch } from "react-icons/si";
import { MousePointerClickIcon } from "lucide-react";
import PageShell from "@/components/PageShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <PageShell title="Our Approach">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Approach</CardTitle>
        </CardHeader>
        <CardContent className="text-base leading-relaxed">
          <p> This section contains our approach to the problem of brain tumor. Brain tumors will always certainly
            show up on an MRI scan, but are missed sometimes due to overlooking or misinterpretation. So we built machine learning models trained to detect 15
            brain tumor classes in their earliest and latest stages. Machines cannot have biases and will look at each image without prejudice, hopefully helping to diagnose
            brain tumors in patients who may have missed it during their medical examinations.<br /><br />

            We must emphasize again that these models should merely be used as a point of
            reference and never as a tool of diagnosis! Please refer to a physician if these results show up as positive. We will NOT be saving your images on any servers and
            all the analysis will be client-sided, meaning that everything will be run on your personal machine. </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* TensorFlow */}
        <Link href="/approach/TensorFlow" className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full transition-shadow group-hover:shadow-md group-hover:ring-primary/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <SiTensorflow className="size-5 text-primary" /> TF CNN Model
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 font-medium text-foreground">
                <MousePointerClickIcon className="size-4" /> Click to try our model!
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <h3 className="font-semibold">TensorFlow- EfficientNetV2B3</h3>
              <p className="text-muted-foreground">Deep learning model trained using a pretrained model. The EfficientNetV2B3 model was transferred and
                trained over 20 epochs and through additional network layers on 500+ images of brain MRI.
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* PyTorch */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <SiPytorch className="size-5 text-muted-foreground" /> PyTorch CNN Model
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">Coming Soon!</Badge>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}

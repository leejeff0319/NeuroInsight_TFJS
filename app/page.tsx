"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import NumberFlow from "@number-flow/react";
import Reveal from "@/components/Reveal";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { models } from "@/lib/models";

const stats = [
  { value: 450000, suffix: "", label: "deaths from brain tumor each year" },
  { value: 4, suffix: "%", label: "of cases missed on an earlier imaging exam" },
  { value: 70, suffix: "%", label: "of misses were evident on prior CT or MRI but overlooked" },
  { value: 30, suffix: "%", label: "of misses were the result of misinterpretation" },
];

export default function Home() {
  const statsRef = useRef<HTMLDivElement>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setStatsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    if (statsRef.current) observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Picture Banner */}
      <Image
        src="/550.png"
        width={1749}
        height={550}
        alt="MRI scanner with its patient table in a blue-lit room"
        priority
        className="h-auto w-full"
      />

      {/* Brief Description/ Mission Statement */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <Reveal>
        <p className="text-lg leading-relaxed sm:text-xl">
          We are data scientists propelled by passion and personal experience.  Brain Tumors often present with unknown etiology and generic symptoms,
          making them difficult to detect until it is too late.
          NeuroQ is our personal project, developed with the hope of preventing more cases of undetected brain tumors.
          This model is only for reference, and should NOT be used for diagnosis.
        </p>
        </Reveal>
      </section>

      {/* Explanation of Brain Tumor in todays society and Picture */}
      <section className="bg-sky">
        <Reveal className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-4">
            <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              The Elusiveness of Brain Tumor
            </h2>
            <p className="leading-relaxed">
              Brain tumor is the sixth most common malignancy worldwide, in which about 450,000 individuals are known to die from each year. Physicians are known to have missed
              an opportunity to diagnose head and neck cancer on an earlier imaging exam in about 4% of cases.
              In about 70% of such misses, cancer was evident on prior CT or MRI and the physician overlooked it, while the other 30% were the result of misinterpretation.
            </p>
            <p className="leading-relaxed">
              An early detection is crucial to improving outcomes. It is possible when patients often undergo head and neck imaging for various nonspecific symptoms,
              and present opportunity for intervention. Maybe with the help of AI, the number of misdiagnosis could go down even lower.
            </p>
          </div>
          <Image
            src="/brain-tumor-300.png"
            width={1297}
            height={303}
            alt="Illustration of a glowing brain floating above two open hands, surrounded by network lines"
            className="h-auto w-full rounded-xl"
          />
        </Reveal>

        <Reveal className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div ref={statsRef} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(({ value, suffix, label }) => (
            <Card key={label}>
              <CardContent className="flex flex-col gap-1">
                <span className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
                  <NumberFlow value={statsVisible ? value : 0} suffix={suffix} />
                </span>
                <span className="text-sm text-muted-foreground">{label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Source:{" "}
          <a
            href="https://radiologybusiness.com/topics/care-delivery/healthcare-quality/radiologist-missed-head-and-neck-cancer-imaging"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Canadian Association of Radiologists Journal
          </a>{" "}
          (via radiologybusiness.com)
        </p>
        </Reveal>
      </section>

      {/* The 3 ML Models */}
      <Reveal>
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 md:grid-cols-3">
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
            </CardHeader>
            {model.links && (
              <CardFooter className="flex-wrap gap-2">
                <Link href="/approach/TensorFlow" className={buttonVariants()}>TensorFlow Model</Link>
                <Link href="/code/TensorFlow" className={buttonVariants({ variant: "outline" })}>Model Code</Link>
              </CardFooter>
            )}
          </Card>
        ))}
      </section>
      </Reveal>
    </>
  );
}

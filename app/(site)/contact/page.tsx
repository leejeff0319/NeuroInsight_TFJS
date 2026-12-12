import PageShell from "@/components/PageShell";
import Contact from "@/components/Contact";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <PageShell title="Contact Us">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Please Contact us Through this Form!</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="text-base leading-relaxed"> Do you have any questions for us? Feel free to reach out!  Please fill out the form below with your name, email address,
            and your message, and we will get back to you as soon as possible. Your feedback is valuable to us, and we aim to provide you with a prompt response.</p>
          <Contact />
        </CardContent>
      </Card>
    </PageShell>
  );
}

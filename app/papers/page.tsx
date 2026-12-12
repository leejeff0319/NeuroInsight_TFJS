import PageShell from "@/components/PageShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <PageShell title="Papers">
      <div className="grid gap-6 sm:grid-cols-2">
        {[1, 2].map((paper) => (
          <Card key={paper}>
            <CardHeader>
              <CardTitle className="text-lg">Coming Soon!</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary">Under Preparataion</Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}

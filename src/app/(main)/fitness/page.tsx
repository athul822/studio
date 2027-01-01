import FitnessDashboard from "@/components/fitness/FitnessDashboard";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export default function FitnessPage() {
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild className="-ml-2 h-10 w-10">
          <Link href="/" aria-label="Back to home">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Health &amp; Fitness
          </h1>
          <p className="text-xs text-muted-foreground">
            Synced activity from Google Fit
          </p>
        </div>
      </div>

      <FitnessDashboard />
    </div>
  );
}

import FitnessDashboard from "@/components/fitness/FitnessDashboard";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export default function FitnessPage() {
    return (
        <div className="p-4 space-y-4 bg-slate-50 min-h-screen pb-20">
            <div className="flex items-center gap-2 mb-4">
                <Button variant="ghost" size="icon" asChild className="-ml-2">
                    <Link href="/">
                        <ChevronLeft className="h-6 w-6" />
                    </Link>
                </Button>
                <h1 className="text-xl font-bold">Health & Fitness</h1>
            </div>

            <FitnessDashboard />
        </div>
    );
}

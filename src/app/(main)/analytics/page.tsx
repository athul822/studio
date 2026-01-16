import { BarChart2 } from "lucide-react";
import { WeeklyActivityChart, TimeSpentChart } from "@/components/analytics/charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";

export default function AnalyticsPage() {
  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold font-headline flex items-center gap-2">
        <BarChart2 className="h-6 w-6 text-primary"/>
        Analytics
      </h1>

      <WeeklyActivityChart />
      <TimeSpentChart />
      
      <Card>
          <CardHeader>
              <CardTitle>Activity Heatmap</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
             <Calendar
                mode="multiple"
                selected={[new Date(2024, 6, 8), new Date(2024, 6, 12), new Date(2024, 6, 15), new Date(2024, 6, 20)]}
                className="p-0"
                classNames={{
                    day_selected: "bg-primary/80 text-primary-foreground hover:bg-primary/90 focus:bg-primary/90"
                }}
             />
          </CardContent>
      </Card>

    </div>
  );
}

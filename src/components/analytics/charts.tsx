"use client";

import { Bar, BarChart, Line, LineChart, XAxis, YAxis } from "recharts";
import { parseLocalDate } from "@/lib/utils/date";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

export type WeeklyActivityPoint = {
  date: string;
  day: string;
  completed: number;
  total: number;
};

const weeklyActivityChartConfig = {
  completed: {
    label: "Completed",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export function WeeklyActivityChart({
  data,
}: {
  data: WeeklyActivityPoint[];
}) {
  const hasAny = data.some((d) => d.completed > 0);

  return (
    <Card className="border-border/80 bg-card shadow-sm">
      <CardHeader className="p-3.5 pb-2">
        <CardTitle className="text-sm font-semibold">Weekly Activity</CardTitle>
        <CardDescription className="text-xs">
          Completed check-ins over the last 7 days
        </CardDescription>
      </CardHeader>
      <CardContent className="p-3.5 pt-0">
        {!hasAny ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No check-ins recorded in the last 7 days.
          </div>
        ) : (
          <ChartContainer
            config={weeklyActivityChartConfig}
            className="h-[190px] w-full"
          >
            <BarChart accessibilityLayer data={data}>
              <XAxis
                dataKey="day"
                tickLine={false}
                tickMargin={8}
                axisLine={false}
                fontSize={11}
              />
              <YAxis hide allowDecimals={false} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Bar
                dataKey="completed"
                fill="var(--color-completed)"
                radius={6}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export type TimeSpentPoint = {
  date: string;
  minutes: number;
};

const timeSpentChartConfig = {
  minutes: {
    label: "Minutes",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export function TimeSpentChart({ data }: { data: TimeSpentPoint[] }) {
  const hasAny = data.some((d) => d.minutes > 0);

  return (
    <Card className="border-border/80 bg-card shadow-sm">
      <CardHeader className="p-3.5 pb-2">
        <CardTitle className="text-sm font-semibold">Time Spent Trend</CardTitle>
        <CardDescription className="text-xs">
          Total logged activity minutes per day
        </CardDescription>
      </CardHeader>
      <CardContent className="p-3.5 pt-0">
        {!hasAny ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No timed activities logged in the last 7 days.
          </div>
        ) : (
          <ChartContainer
            config={timeSpentChartConfig}
            className="h-[190px] w-full"
          >
            <LineChart
              accessibilityLayer
              data={data}
              margin={{ left: 8, right: 8, top: 8 }}
            >
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                fontSize={11}
                tickFormatter={(value) =>
                  parseLocalDate(value).toLocaleDateString("en-US", {
                    day: "numeric",
                    month: "short",
                  })
                }
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Line
                dataKey="minutes"
                type="monotone"
                stroke="var(--color-minutes)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

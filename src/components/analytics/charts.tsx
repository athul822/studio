"use client"

import { Bar, BarChart, Line, LineChart, XAxis, YAxis } from "recharts"
import { parseLocalDate } from "@/lib/utils/date"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const weeklyActivityData = [
  { day: "Mon", completed: 18, total: 24 },
  { day: "Tue", completed: 20, total: 24 },
  { day: "Wed", completed: 22, total: 24 },
  { day: "Thu", completed: 15, total: 24 },
  { day: "Fri", completed: 23, total: 24 },
  { day: "Sat", completed: 18, total: 24 },
  { day: "Sun", completed: 19, total: 24 },
]

const weeklyActivityChartConfig = {
  completed: {
    label: "Completed",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig

export function WeeklyActivityChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly Activity</CardTitle>
        <CardDescription>Completion rate for the last 7 days</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={weeklyActivityChartConfig}>
          <BarChart accessibilityLayer data={weeklyActivityData}>
            <XAxis
              dataKey="day"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <YAxis dataKey="total" hide/>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Bar dataKey="completed" fill="var(--color-completed)" radius={8} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

const timeSpentData = [
  { date: "2024-07-01", exercise: 30, reading: 20, work: 120 },
  { date: "2024-07-02", exercise: 45, reading: 30, work: 90 },
  { date: "2024-07-03", exercise: 0, reading: 60, work: 150 },
  { date: "2024-07-04", exercise: 60, reading: 15, work: 60 },
  { date: "2024-07-05", exercise: 30, reading: 45, work: 180 },
  { date: "2024-07-06", exercise: 90, reading: 0, work: 0 },
  { date: "2024-07-07", exercise: 20, reading: 20, work: 20 },
]

const timeSpentChartConfig = {
  exercise: {
    label: "Exercise",
    color: "hsl(var(--chart-1))",
  },
  reading: {
    label: "Reading",
    color: "hsl(var(--chart-2))",
  },
  work: {
    label: "Work",
    color: "hsl(var(--chart-3))",
  }
} satisfies ChartConfig

export function TimeSpentChart() {
    return (
    <Card>
      <CardHeader>
        <CardTitle>Time Spent Trend</CardTitle>
        <CardDescription>Minutes spent on key activities</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={timeSpentChartConfig}>
          <LineChart
            accessibilityLayer
            data={timeSpentData}
            margin={{
              left: 12,
              right: 12,
            }}
          >
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => parseLocalDate(value).toLocaleDateString('en-US', { day: 'numeric', month: 'short'})}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Line
              dataKey="exercise"
              type="monotone"
              stroke="var(--color-exercise)"
              strokeWidth={2}
              dot={false}
            />
             <Line
              dataKey="reading"
              type="monotone"
              stroke="var(--color-reading)"
              strokeWidth={2}
              dot={false}
            />
             <Line
              dataKey="work"
              type="monotone"
              stroke="var(--color-work)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

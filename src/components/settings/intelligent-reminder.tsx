"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { intelligentCheckinReminder } from "@/ai/flows/intelligent-checkin-reminders";
import type { IntelligentCheckinReminderOutput } from "@/ai/flows/intelligent-checkin-reminders";
import { Loader2, Sparkles } from "lucide-react";
import { format } from "date-fns";

const defaultPastActivity = JSON.stringify([
  {"timestamp":"2024-07-20T21:05:00Z", "activity":"completed check-in"},
  {"timestamp":"2024-07-19T20:45:00Z", "activity":"completed check-in"},
  {"timestamp":"2024-07-18T21:30:00Z", "activity":"completed check-in"},
  {"timestamp":"2024-07-17T21:15:00Z", "activity":"completed check-in"}
], null, 2);

const defaultUserPrefs = JSON.stringify({
  "preferredTimeRange": "evening",
  "doNotDisturb": ["23:00-07:00"]
}, null, 2);


export function IntelligentReminder() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<IntelligentCheckinReminderOutput | null>(null);

  const form = useForm({
    defaultValues: {
      pastActivityData: defaultPastActivity,
      userPreferences: defaultUserPrefs
    }
  });

  async function onSubmit(values: { pastActivityData: string, userPreferences: string }) {
    setLoading(true);
    setResult(null);
    try {
      const reminder = await intelligentCheckinReminder(values);
      setResult(reminder);
    } catch (e) {
      console.error(e);
      // You would show a toast here in a real app
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary"/>
            Intelligent Reminder
        </CardTitle>
        <CardDescription>
          Let AI find the perfect time for your daily check-in based on your habits.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="pastActivityData"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Past Activity Data (JSON)</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={6} className="font-mono text-xs"/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="userPreferences"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User Preferences (JSON)</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} className="font-mono text-xs"/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              Find Optimal Time
            </Button>
          </form>
        </Form>
        {result && (
            <Card className="mt-4 bg-primary/10">
                <CardHeader>
                    <CardTitle>Recommendation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    <p className="text-lg font-semibold">
                        Suggested Time: <span className="text-primary">{format(new Date(result.optimalReminderTime), "h:mm a")}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{result.reasoning}</p>
                </CardContent>
            </Card>
        )}
      </CardContent>
    </Card>
  );
}

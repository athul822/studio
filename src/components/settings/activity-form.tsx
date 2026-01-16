"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Activity } from "@/lib/types";
import { useState, useEffect } from "react";

const activitySchema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
  type: z.enum(["boolean", "time_minutes", "progress_percent", "number"]),
  icon: z.string().min(1, "Icon is required"),
  color: z.string().min(1, "Color is required"),
  unit: z.string().optional(),
  is_active: z.boolean(),
  show_on_dashboard: z.boolean(),
});

export type ActivityFormValues = z.infer<typeof activitySchema>;

interface ActivityFormProps {
  activity?: Activity;
  children: React.ReactNode;
  onSave: (data: ActivityFormValues) => void;
}

const defaultFormValues = {
  name: "",
  category: "",
  type: "boolean" as const,
  icon: "Activity",
  color: "text-gray-500",
  unit: "",
  is_active: true,
  show_on_dashboard: false,
};

export function ActivityForm({ activity, children, onSave }: ActivityFormProps) {
  const [open, setOpen] = useState(false);
  
  const form = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: activity
      ? {
          name: activity.name,
          category: activity.category,
          type: activity.type,
          icon: activity.icon,
          color: activity.color,
          unit: activity.unit || '',
          is_active: activity.is_active,
          show_on_dashboard: activity.show_on_dashboard,
        }
      : defaultFormValues,
  });

  useEffect(() => {
    if (open) {
      const formValues = activity
        ? {
            name: activity.name,
            category: activity.category,
            type: activity.type,
            icon: activity.icon,
            color: activity.color,
            unit: activity.unit || '',
            is_active: activity.is_active,
            show_on_dashboard: activity.show_on_dashboard,
          }
        : defaultFormValues;
      form.reset(formValues);
    }
  }, [open, activity, form]);

  const activityType = form.watch("type");

  const onSubmit = (data: ActivityFormValues) => {
    onSave(data);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{activity ? "Edit Activity" : "Add New Activity"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Activity Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Morning Run" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Health" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an activity type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="boolean">Done / Not Done</SelectItem>
                      <SelectItem value="time_minutes">Time (minutes)</SelectItem>
                      <SelectItem value="progress_percent">Progress (%)</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            { (activityType === 'time_minutes' || activityType === 'number') &&
                 <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Unit</FormLabel>
                        <FormControl>
                            <Input placeholder="e.g. min, reps" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            }
             <FormField
              control={form.control}
              name="icon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Icon Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. HeartPulse (from lucide-react)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tailwind Color Class</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. text-red-500" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <div className="flex space-x-4">
                <FormField
                    control={form.control}
                    name="is_active"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 flex-1">
                        <div className="space-y-0.5">
                            <FormLabel>Active</FormLabel>
                        </div>
                        <FormControl>
                            <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            />
                        </FormControl>
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="show_on_dashboard"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 flex-1">
                        <div className="space-y-0.5">
                            <FormLabel>Show on Dashboard</FormLabel>
                        </div>
                        <FormControl>
                            <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            />
                        </FormControl>
                        </FormItem>
                    )}
                />
            </div>
            <DialogFooter>
                <Button type="submit">Save Activity</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

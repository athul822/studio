"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import * as LucideIcons from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Activity as ActivityIcon,
  Trash2
} from "lucide-react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Activity } from "@/lib/types";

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

const PRESET_ICONS = [
  "Activity", "Heart", "Target", "Flame", "GlassWater", "Moon", "Sun", "Utensils",
  "Dumbbell", "BookOpen", "Briefcase", "Coffee", "Gamepad2", "Music", "Plane",
  "ShoppingBag", "Smile", "Code", "PenTool", "Timer", "CheckCircle2"
];

const PRESET_COLORS = [
  { name: "Gray", class: "text-gray-500", bg: "bg-gray-500" },
  { name: "Red", class: "text-red-500", bg: "bg-red-500" },
  { name: "Orange", class: "text-orange-500", bg: "bg-orange-500" },
  { name: "Amber", class: "text-amber-500", bg: "bg-amber-500" },
  { name: "Yellow", class: "text-yellow-500", bg: "bg-yellow-500" },
  { name: "Green", class: "text-green-500", bg: "bg-green-500" },
  { name: "Emerald", class: "text-emerald-500", bg: "bg-emerald-500" },
  { name: "Teal", class: "text-teal-500", bg: "bg-teal-500" },
  { name: "Cyan", class: "text-cyan-500", bg: "bg-cyan-500" },
  { name: "Sky", class: "text-sky-500", bg: "bg-sky-500" },
  { name: "Blue", class: "text-blue-500", bg: "bg-blue-500" },
  { name: "Indigo", class: "text-indigo-500", bg: "bg-indigo-500" },
  { name: "Violet", class: "text-violet-500", bg: "bg-violet-500" },
  { name: "Purple", class: "text-purple-500", bg: "bg-purple-500" },
  { name: "Fuchsia", class: "text-fuchsia-500", bg: "bg-fuchsia-500" },
  { name: "Pink", class: "text-pink-500", bg: "bg-pink-500" },
  { name: "Rose", class: "text-rose-500", bg: "bg-rose-500" },
];

const PRESET_CATEGORIES = [
  "Health", "Fitness", "Work", "Productivity", "Learning", "Reading", "Mindfulness", "Hobbies", "Social", "Home"
];

const defaultFormValues = {
  name: "",
  category: "",
  type: "boolean" as const,
  icon: "Activity",
  color: "text-blue-500",
  unit: "",
  is_active: true,
  show_on_dashboard: true,
};

interface ActivityFormProps {
  activity?: Activity;
  children: React.ReactNode;
  onSave: (data: ActivityFormValues) => void;
  onDelete?: (id: string) => void;
}

export function ActivityForm({ activity, children, onSave, onDelete }: ActivityFormProps) {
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
                  <div className="flex flex-col gap-2">
                    <Select
                      onValueChange={(val) => {
                        if (val !== "custom") field.onChange(val);
                      }}
                      defaultValue={PRESET_CATEGORIES.includes(field.value) ? field.value : "custom"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PRESET_CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                        <SelectItem value="custom">Custom...</SelectItem>
                      </SelectContent>
                    </Select>
                    {(!PRESET_CATEGORIES.includes(field.value) || field.value === "") && (
                      <Input
                        placeholder="Type custom category..."
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                    )}
                  </div>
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
                      <SelectItem value="boolean">Yes / No (Checkbox)</SelectItem>
                      <SelectItem value="time_minutes">Time (minutes)</SelectItem>
                      <SelectItem value="progress_percent">Progress (%)</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {(activityType === 'time_minutes' || activityType === 'number') &&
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
                  <FormLabel>Icon</FormLabel>
                  <FormControl>
                    <div className="rounded-md border p-2">
                      <ScrollArea className="h-[120px]">
                        <div className="grid grid-cols-7 gap-2">
                          {PRESET_ICONS.map((iconName) => {
                            const IconComp = (LucideIcons as any)[iconName] || LucideIcons.Activity;
                            return (
                              <Button
                                key={iconName}
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={cn(
                                  "h-8 w-8 p-0",
                                  field.value === iconName && "bg-accent text-accent-foreground ring-2 ring-primary"
                                )}
                                onClick={() => field.onChange(iconName)}
                              >
                                <IconComp className="h-4 w-4" />
                              </Button>
                            );
                          })}
                        </div>
                      </ScrollArea>
                    </div>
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
                  <FormLabel>Color</FormLabel>
                  <FormControl>
                    <div className="rounded-md border p-2">
                      <div className="flex flex-wrap gap-2">
                        {PRESET_COLORS.map((color) => (
                          <Button
                            key={color.class}
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={cn(
                              "h-6 w-6 rounded-full p-0 transition-all hover:scale-110",
                              color.bg,
                              field.value === color.class && "ring-2 ring-offset-2 ring-primary scale-110"
                            )}
                            onClick={() => field.onChange(color.class)}
                          />
                        ))}
                      </div>
                    </div>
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
            <DialogFooter className="flex items-center justify-between sm:justify-between w-full pt-4">
              {activity && onDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-2"
                  onClick={() => {
                    onDelete(activity.id);
                    setOpen(false);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              ) : <div />}
              <Button type="submit">Save Activity</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

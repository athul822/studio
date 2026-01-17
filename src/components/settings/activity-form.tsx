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
import * as LucideIcons from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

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
  color: "text-slate-500",
  unit: "",
  is_active: true,
  show_on_dashboard: false,
};

function IconDisplay({ name, className }: { name: string, className?: string }) {
  const Icon = (LucideIcons as any)[name] || LucideIcons.Activity;
  return <Icon className={cn("h-5 w-5", className)} />;
}

const iconList = [
    'Activity', 'Apple', 'Award', 'Backpack', 'BedDouble', 'Bike', 'Book', 
    'BrainCircuit', 'Briefcase', 'Brush', 'Bus', 'Cake', 'Calculator', 
    'Camera', 'Car', 'Cat', 'CheckCircle', 'Clapperboard', 'ClipboardCheck', 
    'Clock', 'Cloud', 'Code', 'Coffee', 'Coins', 'Compass', 'Computer', 
    'CookingPot', 'CupSoda', 'Currency', 'Dog', 'Dumbbell', 'Ear', 
    'Feather', 'Film', 'Fish', 'Flag', 'Flame', 'Flower', 'Gamepad2', 
    'Gift', 'Globe', 'GraduationCap', 'Hammer', 'Headphones', 'Heart', 
    'Home', 'Image', 'Lamp', 'Landmark', 'Languages', 'Leaf', 'Lightbulb', 
    'Map', 'Medal', 'MessageSquare', 'Mic', 'Moon', 'Mountain', 'MousePointer', 
    'Music', 'Newspaper', 'Paintbrush', 'Palette', 'PenTool', 'Phone', 
    'Piano', 'PictureInPicture', 'PiggyBank', 'Pilcrow', 'Plane', 'Puzzle', 
    'Pyramid', 'Recycle', 'Rocket', 'Run', 'Save', 'Scale', 'School', 
    'Scissors', 'ScreenShare', 'Settings', 'Shield', 'Ship', 'ShoppingCart', 
    'Smile', 'Sparkles', 'Speaker', 'Star', 'Store', 'Sun', 'Sunrise', 
    'Sunset', 'Swords', 'Target', 'Tent', 'Trophy', 'Tv', 'Umbrella', 
    'Utensils', 'Video', 'Wallet', 'Watch', 'Wrench', 'Zap'
] as const;

const colorList = [
    'text-slate-500', 'text-gray-500', 'text-zinc-500', 'text-neutral-500',
    'text-stone-500', 'text-red-500', 'text-orange-500', 'text-amber-500',
    'text-yellow-500', 'text-lime-500', 'text-green-500', 'text-emerald-500',
    'text-teal-500', 'text-cyan-500', 'text-sky-500', 'text-blue-500',
    'text-indigo-500', 'text-violet-500', 'text-purple-500', 'text-fuchsia-500',
    'text-pink-500', 'text-rose-500'
];


export function ActivityForm({ activity, children, onSave }: ActivityFormProps) {
  const [open, setOpen] = useState(false);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  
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
                    <FormLabel>Icon</FormLabel>
                    <Popover open={iconPickerOpen} onOpenChange={setIconPickerOpen}>
                        <PopoverTrigger asChild>
                            <FormControl>
                                <Button variant="outline" role="combobox" className="w-full justify-start font-normal">
                                    <IconDisplay name={field.value} className="mr-2" />
                                    {field.value}
                                </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[280px] p-0">
                            <ScrollArea className="h-72">
                                <div className="grid grid-cols-6 gap-1 p-2">
                                {(iconList as readonly string[]).map(iconName => (
                                    <Button
                                        key={iconName}
                                        variant="ghost"
                                        size="icon"
                                        type="button"
                                        className={cn("h-10 w-10", field.value === iconName && "bg-accent")}
                                        onClick={() => {
                                            form.setValue("icon", iconName);
                                            setIconPickerOpen(false);
                                        }}
                                    >
                                        <IconDisplay name={iconName} />
                                    </Button>
                                ))}
                                </div>
                            </ScrollArea>
                        </PopoverContent>
                    </Popover>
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
                    <Popover open={colorPickerOpen} onOpenChange={setColorPickerOpen}>
                        <PopoverTrigger asChild>
                             <FormControl>
                                <Button variant="outline" role="combobox" className="w-full justify-start font-normal">
                                    <div className="flex items-center gap-2">
                                        <div className={cn("h-4 w-4 rounded-full", field.value.replace('text-', 'bg-'))} />
                                        <span>{field.value}</span>
                                    </div>
                                </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <div className="grid grid-cols-8 gap-1 p-2">
                            {colorList.map(colorClass => (
                                <Button
                                    key={colorClass}
                                    variant="outline"
                                    size="icon"
                                    type="button"
                                    className={cn("h-8 w-8", field.value === colorClass && "ring-2 ring-ring")}
                                    onClick={() => {
                                        form.setValue("color", colorClass);
                                        setColorPickerOpen(false);
                                    }}
                                >
                                    <div className={cn("h-5 w-5 rounded-full", colorClass.replace('text-', 'bg-'))} />
                                </Button>
                            ))}
                            </div>
                        </PopoverContent>
                    </Popover>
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

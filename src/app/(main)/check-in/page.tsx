"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { mockActivities } from '@/lib/data';
import type { Activity, DailyLogItem } from '@/lib/types';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Save, Repeat, Loader2 } from 'lucide-react';
import { format, addDays, subDays } from 'date-fns';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import * as LucideIcons from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

function ActivityIcon({ name, className }: { name: string, className?: string }) {
  const Icon = (LucideIcons as any)[name] || LucideIcons.Activity;
  return <Icon className={className} />;
}

const ActivityItem = ({ activity }: { activity: Activity }) => {
  const [done, setDone] = useState(false);
  
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 transition-colors data-[done=true]:bg-muted/50" data-done={done}>
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <ActivityIcon name={activity.icon} className={`h-6 w-6 ${activity.color}`} />
                <span className="font-medium">{activity.name}</span>
            </div>
            <Switch checked={done} onCheckedChange={setDone} />
        </div>
        {done && (
             <div className="space-y-3 pl-9">
                {activity.type === 'time_minutes' && (
                    <div className="flex items-center gap-2">
                        <Input type="number" placeholder="0" className="w-20 h-9" />
                        <span className="text-sm text-muted-foreground">{activity.unit}</span>
                    </div>
                )}
                {activity.type === 'progress_percent' && (
                    <div className="flex items-center gap-3">
                         <Slider defaultValue={[0]} max={100} step={1} className="flex-1" />
                         <span className="text-sm font-medium w-12 text-right">0%</span>
                    </div>
                )}
                 {activity.type === 'number' && (
                    <div className="flex items-center gap-2">
                        <Input type="number" placeholder="0" className="w-24 h-9" />
                        {activity.unit && <span className="text-sm text-muted-foreground">{activity.unit}</span>}
                    </div>
                )}
                <Textarea placeholder="Add a note..." className="text-sm" rows={2} />
            </div>
        )}
    </div>
  );
};


export default function CheckInPage() {
  const [date, setDate] = useState<Date>();
  const { toast } = useToast();

  useEffect(() => {
    setDate(new Date());
  }, []);

  const handleSave = () => {
    if (!date) return;
    toast({
        title: "Check-in Saved!",
        description: `Your activities for ${format(date, "MMMM d")} have been logged.`,
    })
  }

  if (!date) {
    return (
      <div className="flex h-screen w-full items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" size="icon" onClick={() => setDate(subDays(date, 1))}>
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant={'outline'} className="w-48 justify-center font-normal">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {format(date, 'MMMM d, yyyy')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(d) => d && setDate(d)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Button variant="ghost" size="icon" onClick={() => setDate(addDays(date, 1))}>
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
      
      <div className="space-y-3">
        {mockActivities.filter(a => a.is_active).map(activity => (
          <ActivityItem key={activity.id} activity={activity} />
        ))}
      </div>

      <div className="mt-6 flex gap-2">
         <Button onClick={handleSave} className="w-full flex-1">
            <Save className="mr-2 h-4 w-4" />
            Save Check-in
        </Button>
        <Button variant="outline" size="icon">
            <Repeat className="h-4 w-4"/>
            <span className="sr-only">Copy from yesterday</span>
        </Button>
      </div>

    </div>
  );
}

"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import type { Activity, DailyLogItem } from '@/lib/types';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Save, Repeat, Loader2 } from 'lucide-react';
import { format, addDays, subDays } from 'date-fns';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import * as LucideIcons from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { getActivities } from '@/lib/services/activity-service';
import { getDailyLog, saveDailyLog, copyDailyLog } from '@/lib/supabase/daily-logs';

function ActivityIcon({ name, className }: { name: string, className?: string }) {
  const Icon = (LucideIcons as any)[name] || LucideIcons.Activity;
  return <Icon className={className} />;
}

interface ActivityItemData {
  activity: Activity;
  done: boolean;
  value?: number;
  note?: string;
}

const ActivityItem = ({
  data,
  onChange
}: {
  data: ActivityItemData;
  onChange: (updated: ActivityItemData) => void;
}) => {
  const { activity, done, value, note } = data;

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 transition-colors data-[done=true]:bg-muted/50" data-done={done}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ActivityIcon name={activity.icon} className={`h-6 w-6 ${activity.color}`} />
          <span className="font-medium">{activity.name}</span>
        </div>
        <Switch
          checked={done}
          onCheckedChange={(checked) => onChange({ ...data, done: checked })}
        />
      </div>
      {done && (
        <div className="space-y-3 pl-9">
          {activity.type === 'time_minutes' && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="0"
                className="w-20 h-9"
                value={value || ''}
                onChange={(e) => onChange({ ...data, value: parseInt(e.target.value) || 0 })}
              />
              <span className="text-sm text-muted-foreground">{activity.unit || 'minutes'}</span>
            </div>
          )}
          {activity.type === 'progress_percent' && (
            <div className="flex items-center gap-3">
              <Slider
                value={[value || 0]}
                max={100}
                step={1}
                className="flex-1"
                onValueChange={(vals) => onChange({ ...data, value: vals[0] })}
              />
              <span className="text-sm font-medium w-12 text-right">{value || 0}%</span>
            </div>
          )}
          {activity.type === 'number' && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="0"
                className="w-24 h-9"
                value={value || ''}
                onChange={(e) => onChange({ ...data, value: parseInt(e.target.value) || 0 })}
              />
              {activity.unit && <span className="text-sm text-muted-foreground">{activity.unit}</span>}
            </div>
          )}
          <Textarea
            placeholder="Add a note..."
            className="text-sm"
            rows={2}
            value={note || ''}
            onChange={(e) => onChange({ ...data, note: e.target.value })}
          />
        </div>
      )}
    </div>
  );
};


export default function CheckInPage() {
  const [date, setDate] = useState<Date>(new Date());
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityData, setActivityData] = useState<Map<string, ActivityItemData>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch activities on mount
  useEffect(() => {
    if (user) {
      getActivities(user.id).then(data => {
        const activeActivities = data.filter(a => a.is_active);
        setActivities(activeActivities);

        // Initialize activity data
        const initialData = new Map<string, ActivityItemData>();
        activeActivities.forEach(activity => {
          initialData.set(activity.id, {
            activity,
            done: false,
            value: 0,
            note: '',
          });
        });
        setActivityData(initialData);
        setLoading(false);
      });
    }
  }, [user]);

  // Load check-in data when date changes
  useEffect(() => {
    if (user && activities.length > 0) {
      const dateStr = format(date, 'yyyy-MM-dd');
      getDailyLog(user.id, dateStr).then(({ items }) => {
        const newData = new Map<string, ActivityItemData>();

        activities.forEach(activity => {
          const existingItem = items.find(item => item.activity_id === activity.id);

          if (existingItem && existingItem.status === 'done') {
            newData.set(activity.id, {
              activity,
              done: true,
              value: existingItem.value !== null ? Number(existingItem.value) : (existingItem.duration_minutes || 0),
              note: existingItem.note || '',
            });
          } else {
            newData.set(activity.id, {
              activity,
              done: false,
              value: 0,
              note: '',
            });
          }
        });

        setActivityData(newData);
      });
    }
  }, [date, user, activities]);

  const handleActivityChange = (activityId: string, updated: ActivityItemData) => {
    setActivityData(prev => {
      const newMap = new Map(prev);
      newMap.set(activityId, updated);
      return newMap;
    });
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const items = Array.from(activityData.values())
        .filter(data => data.done)
        .map(data => ({
          activity_id: data.activity.id,
          status: 'done' as const,
          duration_minutes: data.activity.type === 'time_minutes' ? data.value : undefined,
          value: data.activity.type !== 'time_minutes' ? data.value : undefined,
          note: data.note,
        }));

      await saveDailyLog(user.id, dateStr, items);

      toast({
        title: "Check-in Saved!",
        description: `Your activities for ${format(date, "MMMM d")} have been logged.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save check-in. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyYesterday = async () => {
    if (!user) return;

    try {
      const yesterday = subDays(date, 1);
      const yesterdayStr = format(yesterday, 'yyyy-MM-dd');
      const todayStr = format(date, 'yyyy-MM-dd');

      await copyDailyLog(user.id, yesterdayStr, todayStr);

      // Reload the data
      const { items } = await getDailyLog(user.id, todayStr);
      const newData = new Map<string, ActivityItemData>();

      activities.forEach(activity => {
        const existingItem = items.find(item => item.activity_id === activity.id);

        if (existingItem && existingItem.status === 'done') {
          newData.set(activity.id, {
            activity,
            done: true,
            value: existingItem.value !== null ? Number(existingItem.value) : (existingItem.duration_minutes || 0),
            note: existingItem.note || '',
          });
        } else {
          newData.set(activity.id, {
            activity,
            done: false,
            value: 0,
            note: '',
          });
        }
      });

      setActivityData(newData);

      toast({
        title: "Copied!",
        description: `Data from ${format(yesterday, "MMMM d")} has been copied.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No data found for yesterday or failed to copy.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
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
        {activities.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No active activities found.</p>
            <p className="text-sm">Add some activities in Settings to start tracking!</p>
          </div>
        ) : (
          Array.from(activityData.values()).map(data => (
            <ActivityItem
              key={data.activity.id}
              data={data}
              onChange={(updated) => handleActivityChange(data.activity.id, updated)}
            />
          ))
        )}
      </div>

      {activities.length > 0 && (
        <div className="mt-6 flex gap-2">
          <Button onClick={handleSave} className="w-full flex-1" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Check-in
              </>
            )}
          </Button>
          <Button variant="outline" size="icon" onClick={handleCopyYesterday} disabled={saving}>
            <Repeat className="h-4 w-4" />
            <span className="sr-only">Copy from yesterday</span>
          </Button>
        </div>
      )}

    </div>
  );
}

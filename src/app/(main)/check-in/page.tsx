"use client";

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Progress } from '@/components/ui/progress';
import type { Activity, DailyLogItem } from '@/lib/types';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Save, Repeat, Loader2, Plus, Trash2 } from 'lucide-react';
import { format, addDays, subDays } from 'date-fns';
import { Switch } from '@/components/ui/switch';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { updateActivity } from '@/lib/supabase/activities';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import * as LucideIcons from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { getActivities } from '@/lib/supabase/activities';
import { getDailyLog, saveDailyLog, copyDailyLog } from '@/lib/supabase/daily-logs';
import { getBooks, updateBook } from '@/lib/supabase/books';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Book as BookIcon } from 'lucide-react';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

function ActivityIcon({ name, className }: { name: string, className?: string }) {
  const Icon = (LucideIcons as any)[name] || LucideIcons.Activity;
  return <Icon className={className} />;
}

function createEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `entry_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

interface ActivityEntry {
  entryId: string;
  done: boolean;
  value?: number;
  note?: string;
  metadata?: Record<string, any>;
}

interface ActivityItemData {
  activity: Activity;
  entries: ActivityEntry[];
}

function buildActivityData(activities: Activity[], items: DailyLogItem[]): Map<string, ActivityItemData> {
  const newData = new Map<string, ActivityItemData>();

  activities.forEach(activity => {
    const existingItems = items.filter(
      item => item.activity_id === activity.id && item.status === 'done'
    );

    if (existingItems.length > 0) {
      newData.set(activity.id, {
        activity,
        entries: existingItems.map(existingItem => ({
          entryId: existingItem.id,
          done: true,
          value:
            existingItem.value !== null && existingItem.value !== undefined
              ? Number(existingItem.value)
              : (existingItem.duration_minutes || 0),
          note: existingItem.note || '',
          metadata: {
            ...(existingItem.metadata || {}),
            duration_minutes: existingItem.duration_minutes,
          },
        })),
      });
    } else {
      newData.set(activity.id, {
        activity,
        entries: [
          {
            entryId: createEntryId(),
            done: false,
            value: 0,
            note: '',
            metadata: {},
          },
        ],
      });
    }
  });

  return newData;
}

const EntryFields = ({
  activity,
  entry,
  books,
  onChange,
}: {
  activity: Activity;
  entry: ActivityEntry;
  books: any[];
  onChange: (updated: ActivityEntry) => void;
}) => {
  const { value, note, metadata } = entry;
  const isReading = (activity.category ?? '').toLowerCase() === 'reading';

  return (
    <div className="space-y-4">
      {isReading ? (
        <div className="space-y-3">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Select Book</label>
            <Select
              value={metadata?.book_id || ""}
              onValueChange={(val) => {
                const book = books.find(b => b.id === val);
                onChange({
                  ...entry,
                  metadata: {
                    ...metadata,
                    book_id: val,
                    start_page: book?.current_page || 0
                  }
                });
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a book..." />
              </SelectTrigger>
              <SelectContent>
                {books.map(book => (
                  <SelectItem key={book.id} value={book.id}>{book.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {metadata?.book_id && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">From Page</label>
                <Input
                  type="number"
                  value={metadata.start_page ?? ""}
                  onChange={(e) => onChange({ ...entry, metadata: { ...metadata, start_page: parseInt(e.target.value) || 0 } })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">To Page</label>
                <Input
                  type="number"
                  value={metadata.end_page ?? ""}
                  onChange={(e) => {
                    const end = parseInt(e.target.value) || 0;
                    const start = metadata.start_page || 0;
                    onChange({
                      ...entry,
                      value: Math.max(0, end - start),
                      metadata: { ...metadata, end_page: end }
                    });
                  }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Optional Duration Field for all types except time-specific ones and boolean ones */}
          {activity.type !== 'time_minutes' && activity.type !== 'boolean' && (
            <div className="flex items-center gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold uppercase text-muted-foreground ml-1">Time Spent</label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    placeholder="0"
                    className="w-20 h-9"
                    value={metadata?.duration_minutes || ''}
                    onChange={(e) => onChange({
                      ...entry,
                      metadata: { ...metadata, duration_minutes: parseInt(e.target.value) || 0 }
                    })}
                  />
                  <span className="text-xs text-muted-foreground">min</span>
                </div>
              </div>
            </div>
          )}

          {activity.type === 'time_minutes' && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                placeholder="0"
                className="w-20 h-9"
                value={value || ''}
                onChange={(e) => onChange({ ...entry, value: parseInt(e.target.value) || 0 })}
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
                onValueChange={(vals) => onChange({ ...entry, value: vals[0] })}
              />
              <span className="text-sm font-medium w-12 text-right">{value || 0}%</span>
            </div>
          )}
          {activity.type === 'number' && (
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold uppercase text-muted-foreground ml-1">
                {activity.unit || 'Units'} Completed
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="0"
                  step="0.1"
                  className="w-24 h-9"
                  value={value || ''}
                  onChange={(e) => onChange({ ...entry, value: parseFloat(e.target.value) || 0 })}
                />
                {activity.unit && <span className="text-sm text-muted-foreground">{activity.unit}</span>}
              </div>
            </div>
          )}
        </div>
      )}

      <Textarea
        placeholder={isReading ? "What did you read today?" : "Add a note..."}
        className="text-sm min-h-[80px]"
        value={note || ''}
        onChange={(e) => onChange({ ...entry, note: e.target.value })}
      />
    </div>
  );
};

const ActivityItem = ({
  data,
  books = [],
  onChange,
  isSortable = false,
  dragHandleProps = {}
}: {
  data: ActivityItemData;
  books?: any[];
  onChange: (updated: ActivityItemData) => void;
  isSortable?: boolean;
  dragHandleProps?: any;
}) => {
  const { activity, entries } = data;
  const anyDone = entries.some(e => e.done);
  const [isExpanded, setIsExpanded] = useState(false);

  // Auto-expand when checked, but allow manual toggle
  useEffect(() => {
    if (anyDone) {
      setIsExpanded(true);
    }
  }, [anyDone]);

  const handleEntryChange = (entryId: string, updatedEntry: ActivityEntry) => {
    onChange({
      ...data,
      entries: entries.map(e => (e.entryId === entryId ? updatedEntry : e)),
    });
  };

  const handleAddEntry = () => {
    onChange({
      ...data,
      entries: [
        ...entries,
        {
          entryId: createEntryId(),
          done: true,
          value: 0,
          note: '',
          metadata: {},
        },
      ],
    });
    setIsExpanded(true);
  };

  const handleRemoveEntry = (entryId: string) => {
    const remaining = entries.filter(e => e.entryId !== entryId);
    onChange({
      ...data,
      entries:
        remaining.length > 0
          ? remaining
          : [
            {
              entryId: createEntryId(),
              done: false,
              value: 0,
              note: '',
              metadata: {},
            },
          ],
    });
  };

  const firstEntry = entries[0];

  return (
    <div
      className="flex flex-col gap-3 rounded-lg border p-4 transition-colors data-[done=true]:bg-muted/50 relative group"
      data-done={anyDone}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {isSortable && (
            <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing p-1 -ml-2 text-muted-foreground/50 hover:text-muted-foreground transition-colors">
              <GripVertical className="h-4 w-4" />
            </div>
          )}
          <div
            className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <ActivityIcon name={activity.icon} className={`h-6 w-6 shrink-0 ${activity.color}`} />
            <div className="flex flex-col truncate">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">{activity.name}</span>
                {entries.length > 1 && (
                  <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                    {entries.filter(e => e.done).length}
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground truncate">{activity.category}</span>
            </div>
            {(anyDone || isExpanded) && (
              <LucideIcons.ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
              />
            )}
          </div>
        </div>
        {entries.length === 1 && firstEntry && (
          <Switch
            checked={firstEntry.done}
            onCheckedChange={(checked) => {
              handleEntryChange(firstEntry.entryId, { ...firstEntry, done: checked });
              if (checked) setIsExpanded(true);
            }}
          />
        )}
      </div>

      {isExpanded && (
        <div className="space-y-4 pl-9">
          {entries.map((entry, index) => (
            <div
              key={entry.entryId}
              className={entries.length > 1 ? 'space-y-3 rounded-md border bg-background/60 p-3' : 'space-y-4'}
            >
              {entries.length > 1 && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Check-in #{index + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={entry.done}
                      onCheckedChange={(checked) =>
                        handleEntryChange(entry.entryId, { ...entry, done: checked })
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => handleRemoveEntry(entry.entryId)}
                      aria-label={`Remove check-in ${index + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}

              <EntryFields
                activity={activity}
                entry={entry}
                books={books}
                onChange={(updated) => handleEntryChange(entry.entryId, updated)}
              />
            </div>
          ))}

          {anyDone && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full border-dashed"
              onClick={handleAddEntry}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add another check-in
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

const SortableActivityItem = ({
  id,
  data,
  books,
  onChange
}: {
  id: string,
  data: ActivityItemData,
  books: any[],
  onChange: (updated: ActivityItemData) => void
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <ActivityItem
        data={data}
        books={books}
        onChange={onChange}
        isSortable={true}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
};


export default function CheckInPage() {
  const [date, setDate] = useState<Date>(new Date());
  const [activities, setActivities] = useState<Activity[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [activityData, setActivityData] = useState<Map<string, ActivityItemData>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sortedActivityIds = useMemo(() => {
    return Array.from(activityData.values())
      .map(d => d.activity.id);
  }, [activityData]);

  // Fetch activities on mount
  useEffect(() => {
    if (user) {
      Promise.all([
        getActivities(user.id),
        getBooks(user.id)
      ]).then(([activitiesData, booksData]) => {
        const activeActivities = (activitiesData || []).filter(a => a.is_active);
        setActivities(activeActivities);
        setBooks(booksData || []);

        // Initialize activity data
        setActivityData(buildActivityData(activeActivities, []));
        setLoading(false);
      }).catch((error) => {
        console.error("Failed to load check-in data:", error);
        setLoading(false);
      });
    }
  }, [user]);

  // Load check-in data when date changes
  useEffect(() => {
    if (user && activities.length > 0) {
      const dateStr = format(date, 'yyyy-MM-dd');
      getDailyLog(user.id, dateStr).then(({ items }) => {
        setActivityData(buildActivityData(activities, items || []));
      }).catch((error) => {
        console.error("Failed to load daily log:", error);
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
      const items = Array.from(activityData.values()).flatMap(data =>
        data.entries
          .filter(entry => entry.done)
          .map(entry => ({
            activity_id: data.activity.id,
            status: 'done' as const,
            duration_minutes:
              data.activity.type === 'time_minutes'
                ? entry.value
                : (entry.metadata?.duration_minutes || undefined),
            value: data.activity.type !== 'time_minutes' ? entry.value : undefined,
            note: entry.note,
            metadata: entry.metadata,
          }))
      );

      await saveDailyLog(user.id, dateStr, items);

      // Also update book progress if applicable
      for (const item of items) {
        if (item.metadata?.book_id && item.metadata?.end_page) {
          await updateBook(user.id, item.metadata.book_id, {
            current_page: item.metadata.end_page
          });
        }
      }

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

      const hasLocalData = Array.from(activityData.values()).some((d) =>
        d.entries.some((e) => e.done || Boolean(e.note?.trim()))
      );
      const existingTarget = await getDailyLog(user.id, todayStr);
      const hasSavedData = Boolean(
        existingTarget.log &&
        (existingTarget.items.length > 0 ||
          existingTarget.log.reflection ||
          existingTarget.log.mood != null ||
          existingTarget.log.energy != null)
      );

      if (hasLocalData || hasSavedData) {
        const confirmed = window.confirm(
          `Data already exists for ${format(date, 'MMMM d, yyyy')}. Replace it with yesterday's check-in?`
        );
        if (!confirmed) return;
      }

      await copyDailyLog(user.id, yesterdayStr, todayStr);

      // Reload the data
      const { items } = await getDailyLog(user.id, todayStr);
      setActivityData(buildActivityData(activities, items));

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

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedActivityIds.indexOf(active.id as string);
      const newIndex = sortedActivityIds.indexOf(over.id as string);

      const items = Array.from(activityData.values());
      const newItems = arrayMove(items, oldIndex, newIndex);

      const newMap = new Map<string, ActivityItemData>();
      newItems.forEach(item => {
        newMap.set(item.activity.id, item);
      });

      setActivityData(newMap);

      // Persist new order
      if (user) {
        try {
          await Promise.all(newItems.map((item, index) =>
            updateActivity(user.id, item.activity.id, { sort_order: index })
          ));
        } catch (error) {
          console.error("Failed to update sort order:", error);
        }
      }
    }
  };

  const completedActivitiesCount = useMemo(() => {
    return Array.from(activityData.values()).filter(d => d.entries.some(e => e.done)).length;
  }, [activityData]);
  const progressPercent = activities.length > 0 ? Math.round((completedActivitiesCount / activities.length) * 100) : 0;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3 pb-24">
      <div className="flex items-center justify-between rounded-xl border border-border/80 bg-card p-1.5 shadow-sm">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10"
          onClick={() => setDate(subDays(date, 1))}
          aria-label="Previous day"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" className="h-10 flex-1 justify-center font-semibold text-sm">
              <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
              {format(date, 'EEE, MMM d, yyyy')}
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
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10"
          onClick={() => setDate(addDays(date, 1))}
          aria-label="Next day"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {activities.length > 0 && (
        <div className="rounded-xl border border-border/80 bg-card px-3.5 py-2.5 shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-muted-foreground">Daily Progress</span>
            <span className="font-semibold text-foreground tabular-nums">
              {completedActivitiesCount}/{activities.length} ({progressPercent}%)
            </span>
          </div>
          <Progress value={progressPercent} className="h-1.5" />
        </div>
      )}

      <div className="space-y-3">
        {activities.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No active activities found.</p>
            <p className="text-sm">Add some activities in Settings to start tracking!</p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sortedActivityIds}
              strategy={verticalListSortingStrategy}
            >
              {Array.from(activityData.values()).map(data => (
                <SortableActivityItem
                  key={data.activity.id}
                  id={data.activity.id}
                  data={data}
                  books={books}
                  onChange={(updated) => handleActivityChange(data.activity.id, updated)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      {activities.length > 0 && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mt-4 pr-16">
          <div className="flex gap-2 rounded-2xl border border-border/80 bg-card/95 p-2 shadow-md backdrop-blur-md">
            <Button onClick={handleSave} className="h-11 flex-1 font-semibold" disabled={saving}>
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
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0"
              onClick={handleCopyYesterday}
              disabled={saving}
              title="Copy from yesterday"
            >
              <Repeat className="h-4 w-4" />
              <span className="sr-only">Copy from yesterday</span>
            </Button>
          </div>
        </div>
      )}

    </div>
  );
}

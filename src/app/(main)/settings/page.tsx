"use client";

import { useState, useEffect } from "react";
import { appStorage } from "@/lib/capacitor/storage";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, Trash2, Edit, PlusCircle, Activity, Clock, SlidersHorizontal, Info, Loader2 } from "lucide-react";
import * as LucideIcons from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { IntelligentReminder } from "@/components/settings/intelligent-reminder";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ActivityForm, type ActivityFormValues } from "@/components/settings/activity-form";
import { BookManager } from "@/components/settings/book-manager";
import type { Activity as ActivityType } from "@/lib/types";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { getActivities, addActivity, updateActivity, deleteActivity } from "@/lib/supabase/activities";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";


function ActivityIcon({ name, className }: { name: string, className?: string }) {
    const Icon = (LucideIcons as any)[name] || LucideIcons.Activity;
    return <Icon className={className} />;
}

const ActivitySettings = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [activities, setActivities] = useState<ActivityType[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            getActivities(user.id).then(data => {
                setActivities(data);
                setLoading(false);
            });
        }
    }, [user]);

    const handleAddActivity = async (data: ActivityFormValues) => {
        if (!user) return;
        const newActivityData = {
            ...data,
            sort_order: activities.length + 1,
        };
        try {
            const newActivityId = await addActivity(user.id, newActivityData);
            const now = new Date().toISOString();
            const newActivity: ActivityType = {
                ...newActivityData,
                id: newActivityId,
                user_id: user.id,
                created_at: now,
                updated_at: now
            };
            setActivities(prev => [...prev, newActivity]);
            toast({ title: "Activity Added", description: "Your new activity has been saved." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to add activity.", variant: "destructive" });
        }
    };

    const handleEditActivity = async (activityId: string, data: ActivityFormValues) => {
        if (!user) return;
        try {
            await updateActivity(user.id, activityId, data);
            setActivities(prev => prev.map(activity =>
                activity.id === activityId
                    ? { ...activity, ...data, updated_at: new Date().toISOString() }
                    : activity
            ));
            toast({ title: "Activity Updated", description: "Your activity has been updated." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to update activity.", variant: "destructive" });
        }
    };

    const handleDeleteActivity = async (activityId: string) => {
        if (!user) return;
        try {
            await deleteActivity(user.id, activityId);
            setActivities(prev => prev.filter(activity => activity.id !== activityId));
            toast({ title: "Activity Deleted", description: "Your activity has been removed." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to delete activity.", variant: "destructive" });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-primary" />Manage Activities</CardTitle>
                <CardDescription>Add, edit, or remove your trackable activities.</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="flex justify-center items-center h-24">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="space-y-2">
                        {activities.map(activity => (
                            <div key={activity.id} className="flex items-center justify-between rounded-lg border p-3">
                                <div className="flex items-center gap-3">
                                    <ActivityIcon name={activity.icon} className={`h-5 w-5 ${activity.color}`} />
                                    <div className="flex flex-col">
                                        <span className="text-sm font-medium">{activity.name}</span>
                                        <span className="text-xs text-muted-foreground capitalize">{activity.category} • {activity.type.replace('_', ' ')}</span>
                                    </div>
                                    <Badge variant={activity.is_active ? "secondary" : "outline"} className="h-fit">
                                        {activity.is_active ? 'Active' : 'Inactive'}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-1">
                                    <ActivityForm
                                        activity={activity}
                                        onSave={(data) => handleEditActivity(activity.id, data)}
                                        onDelete={handleDeleteActivity}
                                    >
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                    </ActivityForm>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <ActivityForm onSave={handleAddActivity}>
                    <Button className="mt-4 w-full">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New Activity
                    </Button>
                </ActivityForm>
            </CardContent>
        </Card>
    )
}

const PreferencesSettings = () => {
    const { toast } = useToast();
    const [reminderTime, setReminderTime] = useState("20:00");
    const [weekStart, setWeekStart] = useState("sunday");

    useEffect(() => {
        let active = true;
        const loadPrefs = async () => {
            const savedTime = await appStorage.getItem("lifesync-reminder-time");
            const savedWeekStart = await appStorage.getItem("lifesync-week-start");
            if (!active) return;
            if (savedTime) setReminderTime(savedTime);
            if (savedWeekStart) setWeekStart(savedWeekStart);
        };
        loadPrefs();
        return () => {
            active = false;
        };
    }, []);

    const handleTimeChange = (val: string) => {
        setReminderTime(val);
        void appStorage.setItem("lifesync-reminder-time", val);
        toast({ title: "Saved", description: `Daily reminder time set to ${val}.` });
    };

    const handleWeekStartChange = (val: string) => {
        setWeekStart(val);
        void appStorage.setItem("lifesync-week-start", val);
        toast({ title: "Saved", description: `Week start updated to ${val}.` });
    };

    return (
        <Card className="border-border/80 bg-card shadow-sm">
            <CardHeader className="p-4 pb-2">
                <CardTitle className="flex items-center gap-2 text-base"><SlidersHorizontal className="h-4 w-4 text-primary" />Preferences</CardTitle>
                <CardDescription className="text-xs">Customize your LifeSync experience.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-4 pt-2">
                <div className="space-y-1.5">
                    <Label htmlFor="reminder-time" className="text-xs">Daily Reminder Time</Label>
                    <Input
                        id="reminder-time"
                        type="time"
                        className="h-10"
                        value={reminderTime}
                        onChange={(e) => handleTimeChange(e.target.value)}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="week-start" className="text-xs">Week Starts On</Label>
                    <Select value={weekStart} onValueChange={handleWeekStartChange}>
                        <SelectTrigger id="week-start" className="h-10">
                            <SelectValue placeholder="Select a day" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="sunday">Sunday</SelectItem>
                            <SelectItem value="monday">Monday</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardContent>
        </Card>
    );
};

const AboutSection = () => {
    const { logout } = useAuth();
    return (
        <Card className="border-border/80 bg-card shadow-sm">
            <CardHeader className="p-4 pb-2">
                <CardTitle className="flex items-center gap-2 text-base"><Info className="h-4 w-4 text-primary" />Account &amp; About</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-4 pt-2">
                <p className="text-xs text-muted-foreground">LifeSync Studio v1.0.0</p>
                <Button variant="destructive" className="h-10 w-full" onClick={logout}>Log Out</Button>
            </CardContent>
        </Card>
    )
}

import { GoogleFitConnect } from "@/components/fitness/GoogleFitConnect";

export default function SettingsPage() {
    return (
        <div className="p-4 space-y-4">
            <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                    Settings
                </h1>
                <p className="text-xs text-muted-foreground">
                    Activities, books, integrations &amp; account
                </p>
            </div>

            <GoogleFitConnect />

            <div className="space-y-4">
                <ActivitySettings />
                <BookManager />
                <PreferencesSettings />
                <IntelligentReminder />
                <AboutSection />
            </div>
        </div>
    );
}

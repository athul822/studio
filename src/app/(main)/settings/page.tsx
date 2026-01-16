"use client";

import { useState, useEffect } from "react";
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
import { getActivities, addActivity, updateActivity, deleteActivity } from "@/lib/services/activity-service";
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
                <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-primary"/>Manage Activities</CardTitle>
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
                                    <span className="text-sm font-medium">{activity.name}</span>
                                    <Badge variant={activity.is_active ? "secondary" : "outline"}>{activity.is_active ? 'Active' : 'Inactive'}</Badge>
                                </div>
                                <div className="flex items-center gap-1">
                                    <ActivityForm activity={activity} onSave={(data) => handleEditActivity(activity.id, data)}>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <Edit className="h-4 w-4"/>
                                        </Button>
                                    </ActivityForm>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive/80 hover:text-destructive">
                                                <Trash2 className="h-4 w-4"/>
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    This action cannot be undone. This will permanently delete this activity.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                <AlertDialogAction onClick={() => handleDeleteActivity(activity.id)}>Delete</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                 <ActivityForm onSave={handleAddActivity}>
                    <Button className="mt-4 w-full">
                        <PlusCircle className="mr-2 h-4 w-4"/>
                        Add New Activity
                    </Button>
                </ActivityForm>
            </CardContent>
        </Card>
    )
}

const PreferencesSettings = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><SlidersHorizontal className="h-5 w-5 text-primary"/>Preferences</CardTitle>
                <CardDescription>Customize your LifeSync experience.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="reminder-time">Daily Reminder Time</Label>
                    <Input id="reminder-time" type="time" defaultValue="20:00" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="week-start">Week Starts On</Label>
                    <Select defaultValue="sunday">
                        <SelectTrigger id="week-start">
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
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Info className="h-5 w-5 text-primary"/>About</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">LifeSync v1.0.0</p>
                <Button variant="outline" className="w-full">Seed Mock Data</Button>
                 <Button variant="destructive" className="w-full" onClick={logout}>Log Out</Button>
            </CardContent>
        </Card>
    )
}


export default function SettingsPage() {
  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold font-headline flex items-center gap-2">
        <SettingsIcon className="h-6 w-6 text-primary"/>
        Settings
      </h1>

      <div className="space-y-4">
        <ActivitySettings />
        <PreferencesSettings />
        <IntelligentReminder />
        <AboutSection />
      </div>
    </div>
  );
}

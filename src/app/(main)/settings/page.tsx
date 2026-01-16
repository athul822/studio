import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { mockActivities } from "@/lib/data";
import { Settings as SettingsIcon, Trash2, Edit, PlusCircle, Activity, Clock, SlidersHorizontal, Info } from "lucide-react";
import * as LucideIcons from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { IntelligentReminder } from "@/components/settings/intelligent-reminder";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

function ActivityIcon({ name, className }: { name: string, className?: string }) {
  const Icon = (LucideIcons as any)[name] || LucideIcons.Activity;
  return <Icon className={className} />;
}

const ActivitySettings = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-primary"/>Manage Activities</CardTitle>
                 <CardDescription>Add, edit, or remove your trackable activities.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    {mockActivities.map(activity => (
                        <div key={activity.id} className="flex items-center justify-between rounded-lg border p-3">
                            <div className="flex items-center gap-3">
                                <ActivityIcon name={activity.icon} className={`h-5 w-5 ${activity.color}`} />
                                <span className="text-sm font-medium">{activity.name}</span>
                                <Badge variant={activity.is_active ? "secondary" : "outline"}>{activity.is_active ? 'Active' : 'Inactive'}</Badge>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <Edit className="h-4 w-4"/>
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive/80 hover:text-destructive">
                                    <Trash2 className="h-4 w-4"/>
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
                 <Button className="mt-4 w-full">
                    <PlusCircle className="mr-2 h-4 w-4"/>
                    Add New Activity
                </Button>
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
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Info className="h-5 w-5 text-primary"/>About</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">LifeSync v1.0.0</p>
                <Button variant="outline" className="w-full">Seed Mock Data</Button>
                 <Button variant="destructive" className="w-full">Log Out</Button>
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

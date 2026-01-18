"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Goal, Activity } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { goalsService } from "@/lib/supabase/goals";
import { Loader2, ArrowLeft, CheckCircle2 } from "lucide-react";
import { GOAL_TEMPLATES, GoalTemplate } from "@/lib/constants/goal-templates";
import { Card } from "@/components/ui/card";

interface GoalFormProps {
    goal?: Goal;
    onSuccess: () => void;
    onCancel: () => void;
}

export function GoalForm({ goal, onSuccess, onCancel }: GoalFormProps) {
    const [loading, setLoading] = useState(false);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [step, setStep] = useState(goal ? "fields" : "template");
    const [selectedTemplate, setSelectedTemplate] = useState<GoalTemplate | null>(null);

    const [formData, setFormData] = useState({
        name: goal?.name || "",
        description: goal?.description || "",
        target_value: goal?.target_value?.toString() || "",
        connection_type: goal?.connection_type || "manual",
        connection_id: goal?.connection_id || "",
        connection_metric: goal?.connection_metric || "count",
        start_date: goal?.start_date || "",
        end_date: goal?.end_date || "",
        status: goal?.status || "active",
    });

    useEffect(() => {
        async function fetchActivities() {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data } = await supabase
                .from("activities")
                .select("*")
                .eq("user_id", user.id)
                .order("name");

            if (data) setActivities(data);
        }

        fetchActivities();
    }, []);

    const handleTemplateSelect = (template: GoalTemplate) => {
        setSelectedTemplate(template);
        setFormData({
            ...formData,
            name: template.defaultName,
            target_value: template.defaultTarget.toString(),
            connection_type: template.connectionType,
            connection_metric: template.id === 'activity' ? 'count' : 'sum_value' // Default for activity is sessions, others is value
        });
        setStep("fields");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const payload: any = {
                name: formData.name,
                description: formData.description,
                target_value: parseFloat(formData.target_value),
                connection_type: formData.connection_type as Goal["connection_type"],
                connection_id: formData.connection_id || undefined,
                connection_metric: formData.connection_metric,
                start_date: formData.start_date || undefined,
                end_date: formData.end_date || undefined,
                status: formData.status as Goal["status"],
            };

            // Ensure progress is 100% if marked as done for a milestone
            if (payload.status === 'done' && payload.target_value === 1) {
                payload.current_value = 1;
            }

            if (goal) {
                await goalsService.updateGoal(goal.id, payload);
            } else {
                await goalsService.createGoal(payload);
            }
            onSuccess();
        } catch (error) {
            console.error("Error saving goal:", error);
            alert("Failed to save goal");
        } finally {
            setLoading(false);
        }
    };

    if (step === "template") {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4">
                {GOAL_TEMPLATES.map((template) => {
                    const Icon = template.icon;
                    return (
                        <Card
                            key={template.id}
                            className="p-4 cursor-pointer hover:border-primary transition-colors flex flex-col items-center text-center gap-2 group"
                            onClick={() => handleTemplateSelect(template)}
                        >
                            <div className="p-3 rounded-full bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                <Icon className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-semibold">{template.name}</h3>
                                <p className="text-xs text-muted-foreground">{template.description}</p>
                            </div>
                        </Card>
                    );
                })}
            </div>
        );
    }

    const isMilestone = selectedTemplate?.id === "milestone" || (goal?.target_value === 1 && goal?.connection_type === 'manual');

    return (
        <form onSubmit={handleSubmit} className="space-y-4 pt-4 max-h-[70vh] overflow-y-auto px-1">
            {!goal && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="px-0 h-auto hover:bg-transparent -mt-2"
                    onClick={() => setStep("template")}
                >
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    Back to templates
                </Button>
            )}

            <div className="space-y-2">
                <Label htmlFor="name">Goal Name</Label>
                <Input
                    id="name"
                    placeholder="e.g., Read 24 Books"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    placeholder="What do you want to achieve?"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="min-h-[80px]"
                />
            </div>

            {!isMilestone ? (
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="target_value">Target Value</Label>
                        <Input
                            id="target_value"
                            type="number"
                            placeholder="e.g. 24"
                            value={formData.target_value}
                            onChange={(e) => setFormData({ ...formData, target_value: e.target.value })}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select
                            value={formData.status}
                            onValueChange={(val) => setFormData({ ...formData, status: val as Goal["status"] })}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="paused">Paused</SelectItem>
                                <SelectItem value="done">Done</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            ) : (
                <div className="bg-muted/50 p-4 rounded-lg flex items-center justify-between border border-dashed">
                    <div className="space-y-1">
                        <p className="text-sm font-medium">Milestone Goal</p>
                        <p className="text-xs text-muted-foreground">This goal is binary (Done or Not Done).</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Label className="text-sm">Completed?</Label>
                        <Button
                            type="button"
                            variant={formData.status === 'done' ? 'default' : 'outline'}
                            size="icon"
                            onClick={() => setFormData({
                                ...formData,
                                status: formData.status === 'done' ? 'active' : 'done',
                                target_value: "1"
                            })}
                        >
                            <CheckCircle2 className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            )}

            {(!isMilestone || goal) && (
                <div className="space-y-2">
                    <Label>Tracking Mode</Label>
                    <Select
                        value={formData.connection_type}
                        onValueChange={(val) => setFormData({ ...formData, connection_type: val as Goal["connection_type"], connection_id: "" })}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="manual">Manual Entry</SelectItem>
                            <SelectItem value="activity">Connected to Activity</SelectItem>
                            <SelectItem value="book_count">Books Finished Count</SelectItem>
                            <SelectItem value="book_pages">Total Pages Read</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            )}

            {formData.connection_type === "activity" && (
                <div className="space-y-4 bg-primary/5 p-4 rounded-lg border border-primary/10">
                    <div className="space-y-2">
                        <Label>Tracking Metric</Label>
                        <Select
                            value={formData.connection_metric}
                            onValueChange={(val) => setFormData({ ...formData, connection_metric: val as any })}
                        >
                            <SelectTrigger className="bg-background">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="count">Session Count (Done logs)</SelectItem>
                                <SelectItem value="sum_value">Sum of Custom Value (e.g. Portraits)</SelectItem>
                                <SelectItem value="sum_duration">Sum of Time Spent (Minutes)</SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-[10px] text-muted-foreground px-1">
                            Choose how to measure progress from this activity.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label>Select Activity</Label>
                        <Select
                            value={formData.connection_id}
                            onValueChange={(val) => setFormData({ ...formData, connection_id: val })}
                        >
                            <SelectTrigger className="bg-background">
                                <SelectValue placeholder="Choose activity..." />
                            </SelectTrigger>
                            <SelectContent>
                                {activities.map((a) => (
                                    <SelectItem key={a.id} value={a.id}>
                                        {a.name} {a.unit ? `(${a.unit})` : ""}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date</Label>
                    <Input
                        id="start_date"
                        type="date"
                        value={formData.start_date}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="end_date">{isMilestone ? "Deadline" : "End Date"}</Label>
                    <Input
                        id="end_date"
                        type="date"
                        value={formData.end_date}
                        onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    />
                </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t sticky bottom-0 bg-background py-2 mt-2">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {goal ? "Update Goal" : "Create Goal"}
                </Button>
            </div>
        </form>
    );
}

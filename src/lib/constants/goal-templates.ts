import { Book, Target, Zap, Rocket } from "lucide-react";

export type GoalTemplateType = "bookworm" | "milestone" | "activity" | "custom";

export interface GoalTemplate {
    id: GoalTemplateType;
    name: string;
    description: string;
    icon: any;
    defaultName: string;
    defaultTarget: number;
    connectionType: "manual" | "activity" | "book_count" | "book_pages";
}

export const GOAL_TEMPLATES: GoalTemplate[] = [
    {
        id: "bookworm",
        name: "Bookworm",
        description: "Track books you've read or total pages reached.",
        icon: Book,
        defaultName: "Read 24 Books",
        defaultTarget: 24,
        connectionType: "book_count",
    },
    {
        id: "milestone",
        name: "Milestone",
        description: "A one-time achievement like 'Release Game Prototype'.",
        icon: Rocket,
        defaultName: "Release Indie Game Prototype",
        defaultTarget: 1,
        connectionType: "manual",
    },
    {
        id: "activity",
        name: "Activity Habit",
        description: "Goal based on consistency of a specific activity.",
        icon: Zap,
        defaultName: "100 Workouts this year",
        defaultTarget: 100,
        connectionType: "activity",
    },
    {
        id: "custom",
        name: "Custom Goal",
        description: "Fully customized goal with manual tracking.",
        icon: Target,
        defaultName: "New Goal",
        defaultTarget: 10,
        connectionType: "manual",
    },
];

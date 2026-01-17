'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "lucide-react";
import { format, getDayOfYear, isLeapYear } from "date-fns";
import { Skeleton } from '@/components/ui/skeleton';

export const DaysLeftCard = () => {
    const [dateInfo, setDateInfo] = useState<{ daysLeft: number; year: number; formattedDate: string } | null>(null);

    useEffect(() => {
        const now = new Date();
        const daysInYear = isLeapYear(now) ? 366 : 365;
        const dayNumber = getDayOfYear(now);
        const daysLeft = daysInYear - dayNumber;
        const year = now.getFullYear();
        const formattedDate = format(now, "eeee, MMMM d");

        setDateInfo({ daysLeft, year, formattedDate });
    }, []);

    if (!dateInfo) {
        return (
            <Card className="bg-primary text-primary-foreground">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">
                        <Skeleton className="h-5 w-32 bg-primary/20" />
                    </CardTitle>
                    <Calendar className="h-4 w-4 text-primary-foreground/70" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-10 w-20 mb-1 bg-primary/20" />
                    <Skeleton className="h-4 w-28 bg-primary/20" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="bg-primary text-primary-foreground">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                    {dateInfo.formattedDate}
                </CardTitle>
                <Calendar className="h-4 w-4 text-primary-foreground/70" />
            </CardHeader>
            <CardContent>
                <div className="text-4xl font-bold">{dateInfo.daysLeft}</div>
                <p className="text-xs text-primary-foreground/70">days left in {dateInfo.year}</p>
            </CardContent>
        </Card>
    );
};

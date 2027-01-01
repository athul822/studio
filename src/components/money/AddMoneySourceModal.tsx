'use client';

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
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
import { Button } from "@/components/ui/button";
import { addMoneySource, updateMoneySource, deleteMoneySource } from "@/lib/supabase/money";
import { useToast } from "@/hooks/use-toast";
import { Landmark, Wallet, TrendingUp, CreditCard, PiggyBank, Heart, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MoneySource } from "@/lib/types";
import { calculateFDMaturity } from "@/lib/utils/money";

const sourceSchema = z.object({
    name: z.string().min(1, "Name is required"),
    source_type: z.enum(['bank_account', 'wallet', 'investment', 'fd', 'credit_card', 'custom']),
    current_balance: z.coerce.number(),
    currency: z.string().default("INR"),
    icon: z.string().default("Landmark"),
    color: z.string().default("bg-blue-100 text-blue-600"),
    credit_limit: z.coerce.number().optional(),
    fd_start_date: z.string().optional(),
    fd_end_date: z.string().optional(),
    fd_interest_rate: z.coerce.number().optional(),
});

type SourceFormValues = z.infer<typeof sourceSchema>;

const PRESET_ICONS = [
    { name: "Landmark", icon: Landmark },
    { name: "Wallet", icon: Wallet },
    { name: "TrendingUp", icon: TrendingUp },
    { name: "CreditCard", icon: CreditCard },
    { name: "PiggyBank", icon: PiggyBank },
    { name: "Heart", icon: Heart },
];

const PRESET_COLORS = [
    { name: "Blue", class: "bg-blue-100 text-blue-600", dot: "bg-blue-500" },
    { name: "Emerald", class: "bg-emerald-100 text-emerald-600", dot: "bg-emerald-500" },
    { name: "Rose", class: "bg-rose-100 text-rose-600", dot: "bg-rose-500" },
    { name: "Amber", class: "bg-amber-100 text-amber-600", dot: "bg-amber-500" },
    { name: "Indigo", class: "bg-indigo-100 text-indigo-600", dot: "bg-indigo-500" },
    { name: "Purple", class: "bg-purple-100 text-purple-600", dot: "bg-purple-500" },
];

export function AddMoneySourceModal({
    isOpen,
    onClose,
    userId,
    onSuccess,
    initialData
}: {
    isOpen: boolean;
    onClose: () => void;
    userId: string;
    onSuccess: () => void;
    initialData?: MoneySource;
}) {
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm<SourceFormValues>({
        resolver: zodResolver(sourceSchema),
        values: initialData ? {
            name: initialData.name,
            source_type: initialData.source_type,
            current_balance: initialData.current_balance,
            currency: initialData.currency,
            icon: initialData.icon || "Landmark",
            color: initialData.color || "bg-blue-100 text-blue-600",
            credit_limit: (initialData.metadata as any)?.credit_limit,
            fd_start_date: (initialData.metadata as any)?.fd_start_date || "",
            fd_end_date: (initialData.metadata as any)?.fd_end_date || "",
            fd_interest_rate: (initialData.metadata as any)?.fd_interest_rate,
        } : {
            name: "",
            source_type: "bank_account",
            current_balance: 0,
            currency: "INR",
            icon: "Landmark",
            color: "bg-blue-100 text-blue-600",
            credit_limit: undefined,
            fd_start_date: "",
            fd_end_date: "",
            fd_interest_rate: undefined,
        }
    });

    const sourceType = form.watch("source_type");
    const watchedBalance = form.watch("current_balance");
    const watchedStart = form.watch("fd_start_date");
    const watchedEnd = form.watch("fd_end_date");
    const watchedRate = form.watch("fd_interest_rate");

    const fdMaturity = sourceType === 'fd'
        ? calculateFDMaturity(Number(watchedBalance) || 0, Number(watchedRate), watchedStart, watchedEnd)
        : null;

    async function onSubmit(data: SourceFormValues) {
        setIsSubmitting(true);
        try {
            const metadata =
                data.source_type === 'credit_card'
                    ? { credit_limit: data.credit_limit }
                    : data.source_type === 'fd'
                        ? {
                              fd_start_date: data.fd_start_date || undefined,
                              fd_end_date: data.fd_end_date || undefined,
                              fd_interest_rate: data.fd_interest_rate ?? undefined,
                          }
                        : {};

            if (initialData) {
                await updateMoneySource(userId, initialData.id, {
                    name: data.name,
                    source_type: data.source_type,
                    current_balance: data.current_balance,
                    currency: data.currency,
                    icon: data.icon,
                    color: data.color,
                    metadata,
                });
                toast({ title: "Money source updated" });
            } else {
                await addMoneySource(userId, {
                    name: data.name,
                    source_type: data.source_type,
                    current_balance: data.current_balance,
                    currency: data.currency,
                    icon: data.icon,
                    color: data.color,
                    display_order: 0,
                    is_active: true,
                    metadata,
                });
                toast({ title: "Money source added" });
            }

            form.reset();
            onSuccess();
            onClose();
        } catch (error: any) {
            toast({
                title: "Error saving source",
                description: error.message,
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleDelete() {
        if (!initialData || !confirm("Are you sure you want to delete this money source?")) return;
        setIsDeleting(true);
        try {
            await deleteMoneySource(userId, initialData.id);
            toast({ title: "Money source deleted" });
            onSuccess();
            onClose();
        } catch (error: any) {
            toast({
                title: "Error deleting source",
                description: error.message,
                variant: "destructive"
            });
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
                <DialogHeader className="flex flex-row items-center justify-between">
                    <DialogTitle>{initialData ? 'Edit Money Source' : 'New Money Source'}</DialogTitle>
                    {initialData && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            onClick={handleDelete}
                            disabled={isDeleting}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Source Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g. HDFC Salary Account" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="source_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Type</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select Type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="bank_account">Bank Account</SelectItem>
                                                <SelectItem value="wallet">Wallet / Cash</SelectItem>
                                                <SelectItem value="investment">Investment</SelectItem>
                                                <SelectItem value="fd">Fixed Deposit</SelectItem>
                                                <SelectItem value="credit_card">Credit Card</SelectItem>
                                                <SelectItem value="custom">Custom</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />

                            {sourceType === 'credit_card' ? (
                                <FormField
                                    control={form.control}
                                    name="credit_limit"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Total Credit Limit (₹)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    {...field}
                                                    onChange={(e) => {
                                                        field.onChange(e);
                                                        // Auto-set current balance to limit if it's 0 (assuming fresh card)
                                                        const val = parseFloat(e.target.value);
                                                        if (!initialData && val > 0 && form.getValues('current_balance') === 0) {
                                                            form.setValue('current_balance', val);
                                                        }
                                                    }}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            ) : (
                                <FormField
                                    control={form.control}
                                    name="current_balance"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Current Balance (₹)</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="0.01" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}
                        </div>

                        {sourceType === 'credit_card' && (
                            <FormField
                                control={form.control}
                                name="current_balance"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Available Credit Now (₹)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" {...field} />
                                        </FormControl>
                                        <div className="text-[10px] text-slate-500">
                                            If you have used ₹5,000 from a ₹50,000 limit, enter ₹45,000 here.
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        {sourceType === 'fd' && (
                            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/40 p-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <FormField
                                        control={form.control}
                                        name="fd_start_date"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Start Date</FormLabel>
                                                <FormControl>
                                                    <Input type="date" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="fd_end_date"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Maturity Date</FormLabel>
                                                <FormControl>
                                                    <Input type="date" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <FormField
                                    control={form.control}
                                    name="fd_interest_rate"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Interest Rate (% p.a.)</FormLabel>
                                            <FormControl>
                                                <Input type="number" step="0.01" placeholder="e.g. 7.25" {...field} value={field.value ?? ""} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {fdMaturity && (
                                    <div className="flex items-center justify-between rounded-lg bg-card px-3 py-2 border border-border/60 text-xs">
                                        <span className="text-muted-foreground">Est. Maturity Return</span>
                                        <div className="text-right">
                                            <p className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                                ₹{fdMaturity.maturityAmount.toLocaleString()}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground">
                                                +₹{fdMaturity.interestEarned.toLocaleString()} interest
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <FormField
                            control={form.control}
                            name="icon"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Icon</FormLabel>
                                    <div className="flex gap-2 p-2 border rounded-md">
                                        {PRESET_ICONS.map((item) => (
                                            <Button
                                                key={item.name}
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className={cn(
                                                    "h-10 w-10 p-0 rounded-lg",
                                                    field.value === item.name && "bg-muted ring-2 ring-primary"
                                                )}
                                                onClick={() => field.onChange(item.name)}
                                            >
                                                <item.icon className="h-5 w-5" />
                                            </Button>
                                        ))}
                                    </div>
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="color"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Branding Color</FormLabel>
                                    <div className="flex flex-wrap gap-3 p-1">
                                        {PRESET_COLORS.map((color) => (
                                            <Button
                                                key={color.class}
                                                type="button"
                                                variant="ghost"
                                                className={cn(
                                                    "h-8 w-8 rounded-full p-0 flex items-center justify-center transition-all hover:scale-110",
                                                    color.dot,
                                                    field.value === color.class && "ring-2 ring-offset-2 ring-primary scale-110"
                                                )}
                                                onClick={() => field.onChange(color.class)}
                                            />
                                        ))}
                                    </div>
                                </FormItem>
                            )}
                        />

                        <DialogFooter className="pt-4">
                            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Creating..." : "Create Source"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog >
    );
}

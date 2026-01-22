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
import { Transaction } from "@/lib/types";
import { addTransaction, updateTransaction, deleteTransaction } from "@/lib/supabase/money";
import { useToast } from "@/hooks/use-toast";
import { Trash2 } from "lucide-react";

const transactionSchema = z.object({
    type: z.enum(["income", "expense", "transfer"]),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    category: z.string().min(1, "Category is required"),
    description: z.string().optional(),
    source_id: z.string().optional(),
    destination_id: z.string().optional(),
    transaction_date: z.string().min(1, "Date is required"),
    tags: z.string().optional(),
})

type TransactionFormValues = z.infer<typeof transactionSchema>;

const EXPENSE_CATEGORIES = ["Food", "Transport", "Shopping", "Bills", "Rent", "Entertainment", "Health", "Other"];
const INCOME_CATEGORIES = ["Salary", "Bonus", "Freelance", "Gift", "Investment", "Other"];

export function TransactionModal({
    isOpen,
    onClose,
    sources,
    userId,
    onSuccess,
    initialData
}: {
    isOpen: boolean;
    onClose: () => void;
    sources: MoneySource[];
    userId: string;
    onSuccess: () => void;
    initialData?: Transaction;
}) {
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const form = useForm<TransactionFormValues>({
        resolver: zodResolver(transactionSchema),
        values: initialData ? {
            type: initialData.type,
            category: initialData.category,
            amount: initialData.amount,
            transaction_date: initialData.transaction_date,
            description: initialData.description || "",
            source_id: initialData.source_id || undefined,
            destination_id: initialData.destination_id || undefined,
            tags: initialData.tags?.join(', ') || "",
        } : {
            type: "expense",
            category: "Food",
            amount: 0,
            transaction_date: new Date().toISOString().split('T')[0],
            description: "",
        }
    });

    const type = form.watch("type");

    async function onSubmit(data: TransactionFormValues) {
        setIsSubmitting(true);
        try {
            const txData = {
                type: data.type,
                amount: data.amount,
                category: data.category,
                description: data.description,
                source_id: data.source_id,
                destination_id: data.destination_id,
                transaction_date: data.transaction_date,
                tags: data.tags ? data.tags.split(',').map(t => t.trim()) : [],
                metadata: {}
            };

            if (initialData) {
                await updateTransaction(userId, initialData.id, txData);
                toast({ title: "Transaction updated" });
            } else {
                await addTransaction(userId, txData);
                toast({ title: "Transaction added" });
            }

            form.reset();
            onSuccess();
            onClose();
        } catch (error: any) {
            toast({
                title: "Error saving transaction",
                description: error.message,
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleDelete() {
        if (!initialData || !confirm("Are you sure you want to delete this transaction? This will also revert the balance changes.")) return;
        setIsDeleting(true);
        try {
            await deleteTransaction(userId, initialData.id);
            toast({ title: "Transaction deleted" });
            onSuccess();
            onClose();
        } catch (error: any) {
            toast({
                title: "Error deleting transaction",
                description: error.message,
                variant: "destructive"
            });
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader className="flex flex-row items-center justify-between">
                    <DialogTitle>{initialData ? 'Edit Transaction' : 'Add Transaction'}</DialogTitle>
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
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Type</FormLabel>
                                    <Select
                                        onValueChange={(val) => {
                                            field.onChange(val);
                                            form.setValue("category", val === 'income' ? 'Salary' : val === 'transfer' ? 'Transfer' : 'Food');
                                        }}
                                        defaultValue={field.value}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Transaction Type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="expense">Expense</SelectItem>
                                            <SelectItem value="income">Income</SelectItem>
                                            <SelectItem value="transfer">Transfer</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Amount (₹)</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="transaction_date"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Date</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {type !== 'transfer' && (
                            <FormField
                                control={form.control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select Category" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(cat => (
                                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                        )}

                        <div className="grid grid-cols-1 gap-4">
                            <FormField
                                control={form.control}
                                name="source_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>
                                            {type === 'transfer' ? 'From Source' : type === 'income' ? 'Deposit To' : 'Pay From'}
                                        </FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select Money Source" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {sources.map(s => (
                                                    <SelectItem key={s.id} value={s.id}>{s.name} (₹{s.current_balance})</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {type === 'transfer' && (
                                <FormField
                                    control={form.control}
                                    name="destination_id"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>To Destination</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select Destination Source" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {sources.map(s => (
                                                        <SelectItem key={s.id} value={s.id}>{s.name} (₹{s.current_balance})</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}
                        </div>

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Input placeholder="What was this for?" {...field} />
                                    </FormControl>
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Saving..." : "Save Transaction"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

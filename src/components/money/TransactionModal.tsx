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
import { Transaction, MoneySource, DebtType, Debt } from "@/lib/types";
import { addTransaction, updateTransaction, deleteTransaction, addDebt, getDebts, getUsedCategories } from "@/lib/supabase/money";
import { useToast } from "@/hooks/use-toast";
import { Trash2, QrCode, Smartphone, X, Plus, Tags } from "lucide-react";
import { QRScannerModal } from "./QRScannerModal";
import { UPIPaymentModal } from "./UPIPaymentModal";
import { UPIParsedData } from "@/lib/utils/upi";
import { Switch } from "@/components/ui/switch";
import { useEffect } from "react";

const transactionSchema = z.object({
    type: z.enum(["income", "expense", "transfer"]),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    category: z.string().min(1, "Category is required"),
    description: z.string().optional(),
    source_id: z.string().optional(),
    destination_id: z.string().optional(),
    transaction_date: z.string().min(1, "Date is required"),
    tags: z.string().optional(),
    upi_vpa: z.string().optional(),
    upi_name: z.string().optional(),
    is_debt: z.boolean().default(false),
    debt_person_name: z.string().optional(),
    linked_debt_id: z.string().optional(),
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
    const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
    const [isUPIPayModalOpen, setIsUPIPayModalOpen] = useState(false);
    const [availableDebts, setAvailableDebts] = useState<Debt[]>([]);
    const [availableCategories, setAvailableCategories] = useState<{ income: string[], expense: string[] }>({
        income: [...INCOME_CATEGORIES],
        expense: [...EXPENSE_CATEGORIES]
    });

    const [isCustomCategory, setIsCustomCategory] = useState(() => {
        if (!initialData || initialData.type === 'transfer') return false;
        const cats = initialData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        // Logic will need to check against default lists only, as fetched lists will include the custom one
        return !cats.includes(initialData.category);
    });

    useEffect(() => {
        if (isOpen && userId) {
            Promise.all([
                getDebts(userId),
                getUsedCategories(userId)
            ]).then(([debtsData, catsData]) => {
                setAvailableDebts(debtsData.filter(d => d.status === 'active'));

                if (catsData.length > 0) {
                    const uniqueIncome = Array.from(new Set([...INCOME_CATEGORIES, ...catsData.filter(c => c.type === 'income').map(c => c.category)]));
                    const uniqueExpense = Array.from(new Set([...EXPENSE_CATEGORIES, ...catsData.filter(c => c.type === 'expense').map(c => c.category)]));
                    setAvailableCategories({
                        income: uniqueIncome,
                        expense: uniqueExpense
                    });
                }
            });
        }
    }, [isOpen, userId]);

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
            is_debt: (initialData.metadata as any)?.is_debt || false,
            debt_person_name: (initialData.metadata as any)?.debt_person_name || "",
            linked_debt_id: (initialData.metadata as any)?.linked_debt_id || "",
        } : {
            type: "expense",
            category: "Food",
            amount: 0,
            transaction_date: new Date().toISOString().split('T')[0],
            description: "",
            upi_vpa: "",
            upi_name: "",
            is_debt: false,
            debt_person_name: "",
            linked_debt_id: "",
        }
    });

    const type = form.watch("type");
    const isDebt = form.watch("is_debt");
    const amount = form.watch("amount");
    const upiVpa = form.watch("upi_vpa");
    const upiName = form.watch("upi_name");

    const handleQRScan = (data: UPIParsedData) => {
        if (data.vpa) form.setValue("upi_vpa", data.vpa);
        if (data.name) form.setValue("upi_name", data.name);
        if (data.amount) form.setValue("amount", parseFloat(data.amount));
        if (data.transactionNote) form.setValue("description", data.transactionNote);
    };

    const handleUPIPayClick = () => {
        setIsUPIPayModalOpen(true);
    };

    const handleUPIStatus = async (status: 'success' | 'failed') => {
        setIsUPIPayModalOpen(false);
        if (status === 'success') {
            toast({
                title: "Payment Success",
                description: "Review and save your transaction details.",
            });
        } else {
            toast({
                title: "Payment Failed",
                description: "The UPI payment was marked as failed.",
                variant: "destructive"
            });
        }
    };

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
                metadata: {
                    upi_vpa: data.upi_vpa,
                    upi_name: data.upi_name,
                    is_debt: data.is_debt,
                    debt_person_name: data.debt_person_name,
                    linked_debt_id: data.linked_debt_id
                }
            };

            let transactionId: string | undefined;

            if (initialData) {
                const updatedTx = await updateTransaction(userId, initialData.id, txData);
                transactionId = updatedTx.id;
                toast({ title: "Transaction updated" });
            } else {
                const newTx = await addTransaction(userId, txData);
                transactionId = newTx.id;
                toast({ title: "Transaction added" });
            }

            // Handle Debt Creation
            if (data.is_debt && data.debt_person_name && transactionId) {
                const debtType: DebtType = data.type === 'expense' ? 'owed_to_me' : 'owed_by_me';
                await addDebt(userId, {
                    name: data.debt_person_name,
                    type: debtType,
                    description: `Created from transaction: ${data.description || data.category}`,
                    principal_amount: data.amount,
                    current_balance: data.amount,
                    interest_rate: 0,
                    interest_type: 'none',
                    start_date: data.transaction_date,
                    status: 'active',
                    related_source_id: data.source_id
                });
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
            <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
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
                                            setIsCustomCategory(false);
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
                                        <div className="flex items-center justify-between">
                                            <FormLabel>Amount (₹)</FormLabel>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 px-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 gap-1 text-[10px] font-bold uppercase tracking-wider"
                                                onClick={() => setIsQRScannerOpen(true)}
                                            >
                                                <QrCode className="h-3 w-3" />
                                                Scan QR
                                            </Button>
                                        </div>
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
                                        {isCustomCategory ? (
                                            <div className="flex gap-2">
                                                <FormControl>
                                                    <Input
                                                        placeholder="Enter custom category name"
                                                        {...field}
                                                        autoFocus
                                                    />
                                                </FormControl>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="shrink-0"
                                                    onClick={() => {
                                                        setIsCustomCategory(false);
                                                        const defaultCat = type === 'income' ? 'Salary' : 'Food';
                                                        form.setValue("category", defaultCat);
                                                    }}
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ) : (
                                            <Select
                                                onValueChange={(val) => {
                                                    if (val === 'custom_req_new') {
                                                        setIsCustomCategory(true);
                                                        field.onChange("");
                                                    } else {
                                                        field.onChange(val);
                                                    }
                                                }}
                                                defaultValue={field.value}
                                                value={field.value}
                                            >
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select Category" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {(type === 'income' ? availableCategories.income : availableCategories.expense).map(cat => (
                                                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                                    ))}
                                                    <SelectItem value="custom_req_new" className="text-indigo-600 font-bold bg-indigo-50 focus:bg-indigo-100 focus:text-indigo-700">
                                                        <span className="flex items-center gap-2">
                                                            <Plus className="h-4 w-4" /> Add New Category
                                                        </span>
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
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

                        {(type === 'expense' || type === 'income') && (
                            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-3">
                                <FormField
                                    control={form.control}
                                    name="is_debt"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm bg-white">
                                            <div className="space-y-0.5">
                                                <FormLabel className="text-sm font-bold text-slate-700">
                                                    {type === 'expense' ? 'Lent to someone?' : 'Borrowed from someone?'}
                                                </FormLabel>
                                                <div className="text-[10px] text-slate-500 font-medium">
                                                    Track this as a NEW debt/credit record
                                                </div>
                                            </div>
                                            <FormControl>
                                                <Switch
                                                    checked={field.value}
                                                    onCheckedChange={(checked) => {
                                                        field.onChange(checked);
                                                        if (checked) form.setValue("linked_debt_id", "");
                                                    }}
                                                />
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />

                                {isDebt ? (
                                    <FormField
                                        control={form.control}
                                        name="debt_person_name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] text-indigo-600 font-bold uppercase">Person Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="Who is this with?" className="bg-white" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                ) : (
                                    <FormField
                                        control={form.control}
                                        name="linked_debt_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] text-slate-400 font-bold uppercase">
                                                    {type === 'income' ? 'Is this a debt repayment?' : 'Paying back a debt?'}
                                                </FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value || ""}>
                                                    <FormControl>
                                                        <SelectTrigger className="bg-white">
                                                            <SelectValue placeholder="Select existing debt (Optional)" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="none">No related debt</SelectItem>
                                                        {availableDebts
                                                            .filter(d => type === 'income' ? d.type === 'owed_to_me' : (d.type === 'owed_by_me' || d.type === 'loan'))
                                                            .map(d => (
                                                                <SelectItem key={d.id} value={d.id}>
                                                                    {d.name} (Balance: ₹{d.current_balance})
                                                                </SelectItem>
                                                            ))
                                                        }
                                                    </SelectContent>
                                                </Select>
                                                <div className="text-[9px] text-slate-400 font-medium italic">
                                                    Linking will deduct this amount from the person's balance.
                                                </div>
                                            </FormItem>
                                        )}
                                    />
                                )}
                            </div>
                        )}

                        {type === 'expense' && (
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">UPI Details (Optional)</h4>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <FormField
                                        control={form.control}
                                        name="upi_vpa"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] text-slate-400 font-bold uppercase">UPI ID (VPA)</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="user@upi" className="h-8 text-xs" {...field} />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="upi_name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] text-slate-400 font-bold uppercase">Payee Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="John Doe" className="h-8 text-xs" {...field} />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <Button
                                    type="button"
                                    className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 shadow-lg shadow-indigo-100"
                                    onClick={handleUPIPayClick}
                                >
                                    <Smartphone className="h-4 w-4" />
                                    {upiVpa ? `Pay ₹${amount || 0} with UPI` : 'Open UPI App'}
                                </Button>
                            </div>
                        )}

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className="rounded-xl">
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isSubmitting} className="rounded-xl bg-slate-900">
                                {isSubmitting ? "Saving..." : "Save Transaction"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
                <QRScannerModal
                    isOpen={isQRScannerOpen}
                    onClose={() => setIsQRScannerOpen(false)}
                    onScanSuccess={handleQRScan}
                />
                <UPIPaymentModal
                    isOpen={isUPIPayModalOpen}
                    onClose={() => setIsUPIPayModalOpen(false)}
                    upiData={{
                        vpa: upiVpa || '',
                        name: upiName,
                        amount: amount?.toString(),
                    }}
                    onStatusChange={handleUPIStatus}
                />
            </DialogContent>
        </Dialog>
    );
}

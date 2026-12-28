'use client';

import { useState, useEffect } from "react";
import { Debt, MoneySource } from "@/lib/types";
import { getDebts, updateDebt, deleteDebt } from "@/lib/supabase/money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Users,
    ArrowUpRight,
    ArrowDownLeft,
    MoreVertical,
    Trash2,
    CheckCircle2,
    Clock,
    Plus
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addDebt } from "@/lib/supabase/money";
import { DebtType } from "@/lib/types";
import { formatLocalDate, parseLocalDate } from "@/lib/utils/date";

interface DebtManagementProps {
    userId: string;
    sources: MoneySource[];
    onClose: () => void;
}

export function DebtManagement({ userId, sources, onClose }: DebtManagementProps) {
    const { toast } = useToast();
    const [debts, setDebts] = useState<Debt[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    // Manual Form State
    const [newDebt, setNewDebt] = useState({
        name: "",
        type: 'owed_to_me' as DebtType,
        amount: "",
        description: ""
    });

    const fetchDebts = async () => {
        try {
            const data = await getDebts(userId);
            setDebts(data);
        } catch (error) {
            console.error("Error fetching debts:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDebts();
    }, [userId]);

    const handleSettle = async (debt: Debt) => {
        if (!confirm(`Settle this debt with ${debt.name}?`)) return;
        try {
            await updateDebt(userId, debt.id, { status: 'settled', current_balance: 0 });
            toast({ title: "Debt settled" });
            fetchDebts();
        } catch (error: any) {
            toast({ title: "Error settling debt", description: error.message, variant: "destructive" });
        }
    };

    const handleAddManualDebt = async () => {
        if (!newDebt.name || !newDebt.amount) return;
        try {
            await addDebt(userId, {
                name: newDebt.name,
                type: newDebt.type,
                description: newDebt.description,
                principal_amount: parseFloat(newDebt.amount),
                current_balance: parseFloat(newDebt.amount),
                interest_rate: 0,
                interest_type: 'none',
                start_date: formatLocalDate(),
                status: 'active'
            });
            toast({ title: "Debt record created" });
            setIsAddModalOpen(false);
            setNewDebt({ name: "", type: 'owed_to_me', amount: "", description: "" });
            fetchDebts();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const handleDelete = async (debt: Debt) => {
        if (!confirm("Delete this debt record?")) return;
        try {
            await deleteDebt(userId, debt.id);
            toast({ title: "Debt record deleted" });
            fetchDebts();
        } catch (error: any) {
            toast({ title: "Error deleting debt", description: error.message, variant: "destructive" });
        }
    };

    const totalOwedToMe = debts
        .filter(d => d.type === 'owed_to_me' && d.status !== 'settled')
        .reduce((acc, d) => acc + Number(d.current_balance), 0);

    const totalIOwe = debts
        .filter(d => (d.type === 'owed_by_me' || d.type === 'loan') && d.status !== 'settled')
        .reduce((acc, d) => acc + Number(d.current_balance), 0);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Debt & Credit</h2>
                    <p className="text-xs text-slate-500">Track who owes you and who you owe</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setIsAddModalOpen(true)} className="rounded-full gap-2">
                        <Plus className="h-4 w-4" /> New
                    </Button>
                    <Button variant="outline" size="sm" onClick={onClose} className="rounded-full">Back</Button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-emerald-50 border-emerald-100 rounded-2xl shadow-sm">
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Owes Me</p>
                    <p className="text-2xl font-black text-emerald-700">₹{totalOwedToMe.toLocaleString()}</p>
                </Card>
                <Card className="p-4 bg-rose-50 border-rose-100 rounded-2xl shadow-sm">
                    <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider mb-1">I Owe</p>
                    <p className="text-2xl font-black text-rose-700">₹{totalIOwe.toLocaleString()}</p>
                </Card>
            </div>

            <div className="space-y-3">
                {debts.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">No debt records found.</p>
                        <p className="text-xs text-slate-400 mt-1">Add transactions marked as debt to see them here.</p>
                    </div>
                ) : (
                    debts.map((debt) => (
                        <Card key={debt.id} className="p-4 rounded-2xl border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-xl ${debt.status === 'settled' ? 'bg-slate-100' :
                                        debt.type === 'owed_to_me' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                                        }`}>
                                        {debt.type === 'owed_to_me' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-900">{debt.name}</p>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] text-slate-500 font-medium">₹{debt.principal_amount.toLocaleString()}</span>
                                            {debt.status === 'settled' ? (
                                                <Badge variant="outline" className="text-[8px] h-4 bg-slate-50 text-slate-400 border-slate-200">Settled</Badge>
                                            ) : (
                                                <Badge variant="outline" className={`text-[8px] h-4 ${debt.type === 'owed_to_me' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
                                                    }`}>
                                                    {debt.type === 'owed_to_me' ? 'Receivable' : 'Payable'}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-right">
                                        <p className={`text-sm font-black ${debt.status === 'settled' ? 'text-slate-400' : 'text-slate-900'}`}>
                                            ₹{debt.current_balance.toLocaleString()}
                                        </p>
                                        <p className="text-[8px] text-slate-400 font-medium uppercase tracking-tighter">
                                            {parseLocalDate(debt.start_date).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                                                <MoreVertical className="h-4 w-4 text-slate-400" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="rounded-xl">
                                            {debt.status !== 'settled' && (
                                                <DropdownMenuItem onClick={() => handleSettle(debt)} className="text-xs font-bold gap-2">
                                                    <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Mark Settled
                                                </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem onClick={() => handleDelete(debt)} className="text-xs font-bold gap-2 text-rose-600">
                                                <Trash2 className="h-3 w-3" /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        </Card>
                    ))
                )}
            </div>

            {/* Manual Add Debt Modal */}
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
                <DialogContent className="sm:max-w-[400px] rounded-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>New Debt/Credit Entry</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Type</label>
                            <Select
                                value={newDebt.type}
                                onValueChange={(val: any) => setNewDebt({ ...newDebt, type: val })}
                            >
                                <SelectTrigger className="rounded-xl">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="owed_to_me">Someone Owes Me (Credit)</SelectItem>
                                    <SelectItem value="owed_by_me">I Owe Someone (Debit)</SelectItem>
                                    <SelectItem value="loan">Loan (I Owe)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Person/Institution Name</label>
                            <Input
                                placeholder="e.g. Rahul"
                                className="rounded-xl"
                                value={newDebt.name}
                                onChange={(e) => setNewDebt({ ...newDebt, name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Amount (₹)</label>
                            <Input
                                type="number"
                                className="rounded-xl"
                                placeholder="0.00"
                                value={newDebt.amount}
                                onChange={(e) => setNewDebt({ ...newDebt, amount: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Notes (Optional)</label>
                            <Input
                                placeholder="What is this for?"
                                className="rounded-xl"
                                value={newDebt.description}
                                onChange={(e) => setNewDebt({ ...newDebt, description: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAddModalOpen(false)} className="rounded-xl">Cancel</Button>
                        <Button onClick={handleAddManualDebt} className="rounded-xl bg-slate-900">Create Record</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

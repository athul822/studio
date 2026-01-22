'use client';

import { useState, useEffect } from "react";
import { SavingsGoal } from "@/lib/types";
import { getSavingsGoals, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal } from "@/lib/supabase/money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PiggyBank, Plus, TrendingUp, MoreVertical, Trash2, Heart, Star, Gift, Home, Car, Laptop } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ICONS = [
    { name: 'PiggyBank', icon: PiggyBank },
    { name: 'Home', icon: Home },
    { name: 'Car', icon: Car },
    { name: 'Laptop', icon: Laptop },
    { name: 'Heart', icon: Heart },
    { name: 'Star', icon: Star },
    { name: 'Gift', icon: Gift },
];

export function SavingsManagement({ userId, onClose }: { userId: string; onClose: () => void }) {
    const { toast } = useToast();
    const [goals, setGoals] = useState<SavingsGoal[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);
    const [contribution, setContribution] = useState("");

    const [newGoal, setNewGoal] = useState({
        name: "",
        target_amount: "",
        icon: "PiggyBank"
    });

    const fetchGoals = async () => {
        try {
            const data = await getSavingsGoals(userId);
            setGoals(data);
        } catch (error) {
            console.error("Error fetching savings goals:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGoals();
    }, [userId]);

    const handleAddGoal = async () => {
        if (!newGoal.name || !newGoal.target_amount) return;
        try {
            await addSavingsGoal(userId, {
                name: newGoal.name,
                target_amount: parseFloat(newGoal.target_amount),
                current_amount: 0,
                icon: newGoal.icon,
                status: 'active'
            });
            toast({ title: "Savings goal created" });
            setIsAddModalOpen(false);
            setNewGoal({ name: "", target_amount: "", icon: "PiggyBank" });
            fetchGoals();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const handleContribute = async () => {
        if (!selectedGoal || !contribution) return;
        try {
            const amount = parseFloat(contribution);
            await updateSavingsGoal(userId, selectedGoal.id, {
                current_amount: Number(selectedGoal.current_amount) + amount
            });
            toast({ title: "Contribution added!" });
            setIsContributionModalOpen(false);
            setContribution("");
            fetchGoals();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const handleDelete = async (goalId: string) => {
        if (!confirm("Delete this goal?")) return;
        try {
            await deleteSavingsGoal(userId, goalId);
            toast({ title: "Goal deleted" });
            fetchGoals();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const totalSaved = goals.reduce((acc, g) => acc + Number(g.current_amount), 0);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Savings Goals</h2>
                    <p className="text-xs text-slate-500">Plan and track your future dreams</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setIsAddModalOpen(true)} className="rounded-full gap-2 text-indigo-600 border-indigo-100 hover:bg-indigo-50 font-bold">
                        <Plus className="h-4 w-4" /> Create Goal
                    </Button>
                    <Button variant="outline" size="sm" onClick={onClose} className="rounded-full">Back</Button>
                </div>
            </div>

            <Card className="p-4 bg-gradient-to-br from-indigo-600 to-violet-700 border-none rounded-3xl shadow-lg relative overflow-hidden">
                <div className="relative z-10">
                    <p className="text-[10px] font-bold text-indigo-100 uppercase tracking-widest mb-1">Total Saved</p>
                    <p className="text-3xl font-black text-white">₹{totalSaved.toLocaleString()}</p>
                </div>
                <div className="absolute top-0 right-0 p-6 opacity-20">
                    <TrendingUp className="h-20 w-20 text-white" />
                </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {goals.length === 0 ? (
                    <div className="col-span-full text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <PiggyBank className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">Stop dreaming, start saving.</p>
                    </div>
                ) : (
                    goals.map((goal) => {
                        const progress = (Number(goal.current_amount) / Number(goal.target_amount)) * 100;
                        const IconComp = ICONS.find(i => i.name === goal.icon)?.icon || PiggyBank;

                        return (
                            <Card key={goal.id} className="p-5 rounded-3xl border-slate-100 shadow-sm hover:shadow-md transition-all group">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                                            <IconComp className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <p className="text-base font-bold text-slate-900">{goal.name}</p>
                                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
                                                ₹{Number(goal.current_amount).toLocaleString()} / ₹{Number(goal.target_amount).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                                                <MoreVertical className="h-4 w-4 text-slate-400" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="rounded-xl">
                                            <DropdownMenuItem onClick={() => {
                                                setSelectedGoal(goal);
                                                setIsContributionModalOpen(true);
                                            }} className="text-xs font-bold gap-2 text-indigo-600">
                                                <Plus className="h-3 w-3" /> Add Contribution
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleDelete(goal.id)} className="text-xs font-bold gap-2 text-rose-600">
                                                <Trash2 className="h-3 w-3" /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                                        <span>Progress</span>
                                        <span className="text-indigo-600">{Math.round(progress)}%</span>
                                    </div>
                                    <Progress value={progress} className="h-2 bg-indigo-50" indicatorClassName="bg-indigo-600" />
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="w-full mt-4 h-8 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold uppercase tracking-widest text-indigo-600 hover:bg-indigo-50"
                                    onClick={() => {
                                        setSelectedGoal(goal);
                                        setIsContributionModalOpen(true);
                                    }}
                                >
                                    Quick Save
                                </Button>
                            </Card>
                        );
                    })
                )}
            </div>

            {/* Add Goal Modal */}
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
                <DialogContent className="sm:max-w-[400px] rounded-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>New Savings Goal</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Goal Name</label>
                            <Input
                                placeholder="e.g. Dream Vacation"
                                className="rounded-xl"
                                value={newGoal.name}
                                onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Target Amount (₹)</label>
                            <Input
                                type="number"
                                className="rounded-xl"
                                placeholder="50000"
                                value={newGoal.target_amount}
                                onChange={(e) => setNewGoal({ ...newGoal, target_amount: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Pick Icon</label>
                            <div className="flex flex-wrap gap-2">
                                {ICONS.map((item) => (
                                    <button
                                        key={item.name}
                                        onClick={() => setNewGoal({ ...newGoal, icon: item.name })}
                                        className={`p-2 rounded-xl transition-all ${newGoal.icon === item.name ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-500'}`}
                                    >
                                        <item.icon className="h-5 w-5" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAddModalOpen(false)} className="rounded-xl">Cancel</Button>
                        <Button onClick={handleAddGoal} className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700">Explore Future</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Contribution Modal */}
            <Dialog open={isContributionModalOpen} onOpenChange={setIsContributionModalOpen}>
                <DialogContent className="sm:max-w-[350px] rounded-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Add Savings</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <div className="p-3 bg-indigo-50 rounded-2xl text-center">
                            <p className="text-xs font-bold text-indigo-600 mb-1">{selectedGoal?.name}</p>
                            <p className="text-xl font-black text-slate-900 tracking-tight">
                                ₹{Number(selectedGoal?.current_amount).toLocaleString()} / ₹{Number(selectedGoal?.target_amount).toLocaleString()}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Amount to Add (₹)</label>
                            <Input
                                type="number"
                                className="rounded-xl text-lg font-bold h-12"
                                placeholder="0.00"
                                autoFocus
                                value={contribution}
                                onChange={(e) => setContribution(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsContributionModalOpen(false)} className="rounded-xl">Cancel</Button>
                        <Button onClick={handleContribute} className="rounded-xl bg-indigo-600 text-white font-bold h-10 px-8">Save Now</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

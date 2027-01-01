'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MoneySource } from "@/lib/types";
import { Landmark, CreditCard, Wallet, TrendingUp, PiggyBank, Plus, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { parseLocalDate } from "@/lib/utils/date";
import { calculateFDMaturity } from "@/lib/utils/money";

const ICON_MAP: Record<string, any> = {
    Landmark,
    CreditCard,
    Wallet,
    TrendingUp,
    PiggyBank
};

export function MoneySourceList({ sources, onAddSource, onEditSource }: { sources: MoneySource[], onAddSource?: () => void, onEditSource?: (source: MoneySource) => void }) {
    return (
        <Card className="border-none shadow-sm bg-muted/30">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-semibold">Money Sources</CardTitle>
                <Button size="icon" variant="ghost" className="rounded-full" onClick={onAddSource}>
                    <Plus className="h-4 w-4" />
                </Button>
            </CardHeader>
            <CardContent className="space-y-3">
                {sources.map(source => {
                    const Icon = ICON_MAP[source.icon || 'Landmark'] || Landmark;
                    const isCC = source.source_type === 'credit_card';
                    const creditLimit = Number(source.metadata?.credit_limit || 0);
                    const available = Number(source.current_balance);
                    const debt = isCC && creditLimit > 0 ? creditLimit - available : 0;

                    const isFD = source.source_type === 'fd';
                    const fdStart = source.metadata?.fd_start_date;
                    const fdEnd = source.metadata?.fd_end_date;
                    const fdRate = source.metadata?.fd_interest_rate;
                    const fdMaturity = isFD
                        ? calculateFDMaturity(Number(source.current_balance), fdRate != null ? Number(fdRate) : undefined, fdStart, fdEnd)
                        : null;

                    return (
                        <div
                            key={source.id}
                            className="flex items-center justify-between p-3 rounded-xl bg-card shadow-sm border border-border/80 hover:shadow-md transition-shadow cursor-pointer group"
                            onClick={() => onEditSource?.(source)}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg transition-colors ${source.color || 'bg-blue-100 text-blue-600'}`}>
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">{source.name}</p>
                                    <p className="text-xs text-muted-foreground capitalize">{source.source_type.replace('_', ' ')}</p>
                                </div>
                            </div>
                            <div className="text-right flex items-center gap-2">
                                <div>
                                    <p className={`font-bold text-sm ${source.current_balance < 0 ? 'text-rose-500' : 'text-foreground'}`}>
                                        ₹{source.current_balance.toLocaleString()}
                                    </p>
                                    {isCC && creditLimit > 0 && (
                                        <div className="flex flex-col items-end">
                                            <p className="text-[10px] text-muted-foreground">
                                                / ₹{creditLimit.toLocaleString()} Limit
                                            </p>
                                            {debt > 0 && (
                                                <p className="text-[10px] text-rose-600 font-semibold truncate">
                                                    ₹{debt.toLocaleString()} Used
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    {isFD && fdMaturity && fdEnd && (
                                        <div className="flex flex-col items-end">
                                            <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                Returns ₹{fdMaturity.maturityAmount.toLocaleString()}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground">
                                                {fdRate}% • Matures {format(parseLocalDate(fdEnd), 'MMM d, yyyy')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                                <MoreVertical className="h-4 w-4 opacity-0 group-hover:opacity-40 transition-opacity" />
                            </div>
                        </div>
                    );
                })}
                {sources.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                        No money sources added yet.
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

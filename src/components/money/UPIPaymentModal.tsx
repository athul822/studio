'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UPI_APPS, generateUPILink, UPIParsedData } from "@/lib/utils/upi";
import { Smartphone, CheckCircle, XCircle } from "lucide-react";
import { useState } from "react";
import Image from "next/image";

interface UPIPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    upiData: UPIParsedData;
    onStatusChange: (status: 'success' | 'failed') => void;
}

export function UPIPaymentModal({ isOpen, onClose, upiData, onStatusChange }: UPIPaymentModalProps) {
    const [hasLaunched, setHasLaunched] = useState(false);

    const handleLaunchApp = (app: typeof UPI_APPS[0]) => {
        const upiLink = generateUPILink(upiData, app.scheme);

        // In mobile browsers, upi:// links are usually handled by the OS
        // Some apps might have specific schemes but the generic upi://pay is standard
        window.location.href = upiLink;
        setHasLaunched(true);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Smartphone className="h-5 w-5 text-indigo-600" />
                        Pay with UPI
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {!hasLaunched ? (
                        <>
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <p className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">Paying To</p>
                                <p className="text-lg font-bold text-slate-900">{upiData.name || 'UPI Merchant'}</p>
                                <p className="text-sm text-slate-500">{upiData.vpa || 'Generic Launch (No VPA)'}</p>
                                {upiData.amount && (
                                    <div className="mt-3 flex items-baseline gap-1">
                                        <span className="text-sm font-medium text-slate-500">Amount:</span>
                                        <span className="text-2xl font-black text-indigo-600">₹{upiData.amount}</span>
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                {UPI_APPS.map((app) => (
                                    <button
                                        key={app.name}
                                        onClick={() => handleLaunchApp(app)}
                                        className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-200 group"
                                    >
                                        <div className="w-12 h-12 relative rounded-xl overflow-hidden shadow-sm group-hover:shadow-md transition-shadow">
                                            <img
                                                src={app.icon}
                                                alt={app.name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">{app.name}</span>
                                    </button>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="text-center space-y-4">
                            <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto">
                                <Smartphone className="h-10 w-10 text-indigo-600" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">Payment Initiated</h3>
                                <p className="text-sm text-slate-500 mt-1">Please complete the payment in your UPI app and return here.</p>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-4">
                                <Button
                                    variant="outline"
                                    className="rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-bold"
                                    onClick={() => onStatusChange('failed')}
                                >
                                    <XCircle className="h-4 w-4 mr-2" />
                                    Failed
                                </Button>
                                <Button
                                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                                    onClick={() => onStatusChange('success')}
                                >
                                    <CheckCircle className="h-4 w-4 mr-2" />
                                    Success
                                </Button>
                            </div>

                            <Button
                                variant="ghost"
                                className="text-xs text-slate-400"
                                onClick={() => setHasLaunched(false)}
                            >
                                Re-select App
                            </Button>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

'use client';

import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { parseUPILink, UPIParsedData } from "@/lib/utils/upi";
import { X, Camera } from "lucide-react";

interface QRScannerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onScanSuccess: (data: UPIParsedData) => void;
}

export function QRScannerModal({ isOpen, onClose, onScanSuccess }: QRScannerModalProps) {
    const [error, setError] = useState<string | null>(null);
    const scannerRef = useRef<Html5QrcodeScanner | null>(null);

    useEffect(() => {
        if (isOpen) {
            // Delay initialization slightly to ensure the DOM element exists
            const timer = setTimeout(() => {
                try {
                    scannerRef.current = new Html5QrcodeScanner(
                        "qr-reader",
                        { fps: 10, qrbox: { width: 250, height: 250 } },
                        /* verbose= */ false
                    );

                    scannerRef.current.render(
                        (decodedText) => {
                            const upiData = parseUPILink(decodedText);
                            if (upiData) {
                                onScanSuccess(upiData);
                                handleClose();
                            } else {
                                setError("Not a valid UPI QR code");
                            }
                        },
                        (err) => {
                            // Suppress frequent scanning errors
                            // console.warn(err);
                        }
                    );
                } catch (err: any) {
                    console.error("Scanner init error:", err);
                    setError(err.message || "Failed to start camera");
                }
            }, 500);

            return () => {
                clearTimeout(timer);
                if (scannerRef.current) {
                    scannerRef.current.clear().catch(err => console.error("Error clearing scanner", err));
                }
            };
        }
    }, [isOpen, onScanSuccess]);

    const handleClose = () => {
        if (scannerRef.current) {
            scannerRef.current.clear().catch(err => console.error("Error clearing scanner", err));
        }
        onClose();
        setError(null);
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle className="flex items-center gap-2">
                            <Camera className="h-5 w-5 text-indigo-600" />
                            Scan UPI QR Code
                        </DialogTitle>
                    </div>
                </DialogHeader>
                <div className="flex flex-col items-center justify-center p-4">
                    <div
                        id="qr-reader"
                        className="w-full overflow-hidden rounded-xl border-2 border-dashed border-slate-200"
                        style={{ minHeight: '300px' }}
                    ></div>
                    {error && (
                        <div className="mt-4 p-2 text-sm text-rose-500 bg-rose-50 rounded-lg w-full text-center">
                            {error}
                        </div>
                    )}
                    <p className="mt-4 text-xs text-slate-500 text-center">
                        Position the QR code within the frame to scan.
                    </p>
                </div>
                <div className="flex justify-center pb-4">
                    <Button variant="outline" onClick={handleClose} className="rounded-full">
                        Cancel
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

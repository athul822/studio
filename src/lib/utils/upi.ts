export interface UPIParsedData {
    vpa: string;
    name?: string;
    amount?: string;
    currency?: string;
    transactionNote?: string;
}

export const parseUPILink = (url: string): UPIParsedData | null => {
    try {
        if (!url.startsWith('upi://pay?')) return null;

        const params = new URLSearchParams(url.split('?')[1]);
        return {
            vpa: params.get('pa') || '',
            name: params.get('pn') || undefined,
            amount: params.get('am') || undefined,
            currency: params.get('cu') || undefined,
            transactionNote: params.get('tn') || undefined,
        };
    } catch (error) {
        console.error('Error parsing UPI link:', error);
        return null;
    }
};

export const generateUPILink = (data: UPIParsedData, appScheme?: string): string => {
    const { vpa, name, amount, currency = 'INR', transactionNote } = data;

    // If no VPA, try to launch the app directly using its scheme
    if (!vpa) {
        return appScheme || 'upi://pay';
    }

    const params = new URLSearchParams();
    params.append('pa', vpa);
    if (name) params.append('pn', name);
    if (amount) params.append('am', amount);
    params.append('cu', currency);
    if (transactionNote) params.append('tn', transactionNote);

    return `upi://pay?${params.toString()}`;
};

export const UPI_APPS = [
    { name: 'Google Pay', scheme: 'googlepay://', package: 'com.google.android.apps.nbu.paisa.user', icon: 'https://www.gstatic.com/images/branding/product/2x/gpay_64dp.png' },
    { name: 'PhonePe', scheme: 'phonepe://', package: 'com.phonepe.app', icon: 'https://upload.wikimedia.org/wikipedia/commons/7/71/PhonePe_Logo.png' },
    { name: 'Paytm', scheme: 'paytmmp://', package: 'net.one97.paytm', icon: 'https://upload.wikimedia.org/wikipedia/commons/4/42/Paytm_logo.png' },
    { name: 'BHIM', scheme: 'bhim://', package: 'in.org.npci.upiapp', icon: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/BHIM_logo.svg/1200px-BHIM_logo.svg.png' },
    { name: 'Amazon Pay', scheme: 'amazonpay://', package: 'com.amazon.mShop.android.shopping', icon: 'https://m.media-amazon.com/images/I/41-qS-18-iL._AC_UF1000,1000_QL80_.jpg' },
    { name: 'Cred', scheme: 'cred://', package: 'com.dreamplug.android.cred', icon: 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7c/CRED_Logo.png/220px-CRED_Logo.png' },
];

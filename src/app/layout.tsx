import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/auth-provider";
import { AndroidLifecycle } from "@/components/capacitor/android-lifecycle";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeSync Studio",
  description: "Premium life tracker and productivity studio.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LifeSync Studio",
  },
};

export const viewport: Viewport = {
  themeColor: "#5ea39d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
          <AndroidLifecycle />
          {children}
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}

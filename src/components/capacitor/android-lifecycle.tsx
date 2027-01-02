"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Network } from "@capacitor/network";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Keyboard } from "@capacitor/keyboard";
import { SplashScreen } from "@capacitor/splash-screen";
import { WifiOff } from "lucide-react";
import { isAndroidApp, isCapacitorNative } from "@/lib/capacitor/platform";
import { useToast } from "@/hooks/use-toast";

export function AndroidLifecycle() {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(true);
  const lastBackPressRef = useRef<number>(0);
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // 1. Hide SplashScreen & sync StatusBar with theme
  useEffect(() => {
    if (!isCapacitorNative()) return;

    SplashScreen.hide().catch(() => {});

    const syncStatusBar = async () => {
      if (!isAndroidApp()) return;
      const isDark = document.documentElement.classList.contains("dark");
      try {
        await StatusBar.setStyle({
          style: isDark ? Style.Dark : Style.Light,
        });
        await StatusBar.setBackgroundColor({
          color: isDark ? "#0f172a" : "#f0f4f2",
        });
      } catch {
        // Ignore if status bar plugin is unavailable
      }
    };

    syncStatusBar();

    const observer = new MutationObserver(() => {
      syncStatusBar();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // 2. Keyboard visibility class on body so fixed bottom nav / FAB don't cover inputs
  useEffect(() => {
    if (!isCapacitorNative()) return;

    let showHandle: { remove: () => Promise<void> } | null = null;
    let hideHandle: { remove: () => Promise<void> } | null = null;

    const setupKeyboard = async () => {
      try {
        showHandle = await Keyboard.addListener("keyboardWillShow", () => {
          document.body.classList.add("capacitor-keyboard-open");
        });
        hideHandle = await Keyboard.addListener("keyboardDidHide", () => {
          document.body.classList.remove("capacitor-keyboard-open");
        });
      } catch {
        // Ignore on unsupported platforms
      }
    };

    setupKeyboard();

    return () => {
      document.body.classList.remove("capacitor-keyboard-open");
      showHandle?.remove();
      hideHandle?.remove();
    };
  }, []);

  // 3. Network connectivity monitoring (Capacitor Network on native, navigator on web)
  useEffect(() => {
    let mounted = true;
    let networkHandle: { remove: () => Promise<void> } | null = null;

    const handleOnline = () => {
      if (!mounted) return;
      setIsOnline(true);
      window.dispatchEvent(new CustomEvent("lifesync:network-online"));
    };

    const handleOffline = () => {
      if (!mounted) return;
      setIsOnline(false);
    };

    if (isCapacitorNative()) {
      Network.getStatus()
        .then((status) => {
          if (mounted) setIsOnline(status.connected);
        })
        .catch(() => {});

      Network.addListener("networkStatusChange", (status) => {
        if (!mounted) return;
        setIsOnline(status.connected);
        if (status.connected) {
          window.dispatchEvent(new CustomEvent("lifesync:network-online"));
        }
      })
        .then((handle) => {
          networkHandle = handle;
        })
        .catch(() => {});
    } else if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
    }

    return () => {
      mounted = false;
      networkHandle?.remove();
      if (typeof window !== "undefined") {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      }
    };
  }, []);

  // 4. Android hardware Back Button & App Resume / Deep Link lifecycle
  useEffect(() => {
    if (!isCapacitorNative()) return;

    let backHandle: { remove: () => Promise<void> } | null = null;
    let stateHandle: { remove: () => Promise<void> } | null = null;
    let urlHandle: { remove: () => Promise<void> } | null = null;

    const setupAppListeners = async () => {
      backHandle = await App.addListener("backButton", ({ canGoBack }) => {
        // Priority 1: Close any open Radix Dialog / AlertDialog / Sheet / Popover
        const openDialog = document.querySelector(
          '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'
        );
        if (openDialog) {
          document.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Escape",
              code: "Escape",
              bubbles: true,
              cancelable: true,
            })
          );
          return;
        }

        // Priority 2: Close open GlobalFAB menu if expanded
        const fabCloseBtn = document.querySelector<HTMLButtonElement>(
          'button[aria-label="Close quick actions"]'
        );
        if (fabCloseBtn) {
          fabCloseBtn.click();
          return;
        }

        // Priority 3: Navigate back on nested routes
        const currentPath = pathnameRef.current;
        if (canGoBack && currentPath !== "/" && currentPath !== "/login") {
          router.back();
          return;
        }

        // Priority 4: Double-back confirmation on main dashboard / login
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          App.exitApp();
        } else {
          lastBackPressRef.current = now;
          toast({
            title: "Press back again to exit",
            duration: 1800,
          });
        }
      });

      stateHandle = await App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) {
          window.dispatchEvent(new CustomEvent("lifesync:app-resumed"));
        } else {
          window.dispatchEvent(new CustomEvent("lifesync:app-paused"));
        }
      });

      urlHandle = await App.addListener("appUrlOpen", ({ url }) => {
        try {
          const parsed = new URL(url);
          if (
            parsed.protocol === "com.lifesync.studio:" &&
            (parsed.host === "auth" || parsed.pathname.startsWith("/auth/callback"))
          ) {
            Browser.close().catch(() => {});
            const callbackPath =
              parsed.host === "auth"
                ? `/auth${parsed.pathname}${parsed.search}`
                : `${parsed.pathname}${parsed.search}`;
            window.location.assign(callbackPath);
            return;
          }
          if (parsed.pathname && parsed.pathname !== "/") {
            router.push(`${parsed.pathname}${parsed.search}`);
          }
        } catch {
          // Ignore malformed deep links
        }
      });
    };

    setupAppListeners();

    return () => {
      backHandle?.remove();
      stateHandle?.remove();
      urlHandle?.remove();
    };
  }, [router, toast]);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 flex w-full items-center justify-center gap-2 bg-amber-500/95 px-3 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-sm"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>You are offline. Changes will sync when reconnected.</span>
    </div>
  );
}

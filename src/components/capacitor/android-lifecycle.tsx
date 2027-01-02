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

type ListenerHandle = { remove: () => Promise<void> };

const HANDLED_AUTH_URL_STORAGE_KEY = "lifesync:last_handled_auth_url";
const handledUrlsInMemory = new Set<string>();

function hasHandledAuthUrl(url: string): boolean {
  if (handledUrlsInMemory.has(url)) return true;
  try {
    return window.sessionStorage.getItem(HANDLED_AUTH_URL_STORAGE_KEY) === url;
  } catch {
    return false;
  }
}

function markAuthUrlHandled(url: string): void {
  handledUrlsInMemory.add(url);
  try {
    window.sessionStorage.setItem(HANDLED_AUTH_URL_STORAGE_KEY, url);
  } catch {
    // Ignore sessionStorage availability errors
  }
}

export function AndroidLifecycle() {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(true);
  const lastBackPressRef = useRef<number>(0);
  const pathnameRef = useRef(pathname);
  const routerRef = useRef(router);
  const toastRef = useRef(toast);
  const lastActiveRef = useRef<boolean>(true);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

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

    let cancelled = false;
    const handles: ListenerHandle[] = [];

    const registerKeyboardListeners = async () => {
      const onShow = () => document.body.classList.add("capacitor-keyboard-open");
      const onHide = () => document.body.classList.remove("capacitor-keyboard-open");

      const registrations = [
        Keyboard.addListener("keyboardWillShow", onShow),
        Keyboard.addListener("keyboardDidShow", onShow),
        Keyboard.addListener("keyboardDidHide", onHide),
      ];

      for (const promise of registrations) {
        try {
          const handle = await promise;
          if (cancelled) {
            await handle.remove().catch(() => {});
          } else {
            handles.push(handle);
          }
        } catch {
          // Ignore on unsupported platforms
        }
      }
    };

    void registerKeyboardListeners();

    return () => {
      cancelled = true;
      document.body.classList.remove("capacitor-keyboard-open");
      handles.forEach((h) => void h.remove().catch(() => {}));
    };
  }, []);

  // 3. Network connectivity monitoring (Capacitor Network on native, navigator on web)
  useEffect(() => {
    let cancelled = false;
    let networkHandle: ListenerHandle | null = null;

    const handleOnline = () => {
      if (cancelled) return;
      setIsOnline(true);
      window.dispatchEvent(new CustomEvent("lifesync:network-online"));
    };

    const handleOffline = () => {
      if (cancelled) return;
      setIsOnline(false);
    };

    if (isCapacitorNative()) {
      Network.getStatus()
        .then((status) => {
          if (!cancelled) setIsOnline(status.connected);
        })
        .catch(() => {});

      Network.addListener("networkStatusChange", (status) => {
        if (cancelled) return;
        setIsOnline(status.connected);
        if (status.connected) {
          window.dispatchEvent(new CustomEvent("lifesync:network-online"));
        }
      })
        .then((handle) => {
          if (cancelled) {
            void handle.remove().catch(() => {});
          } else {
            networkHandle = handle;
          }
        })
        .catch(() => {});
    } else if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
    }

    return () => {
      cancelled = true;
      void networkHandle?.remove().catch(() => {});
      if (typeof window !== "undefined") {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      }
    };
  }, []);

  // 4. Android hardware Back Button, App Resume / Pause & Deep Link lifecycle
  useEffect(() => {
    if (!isCapacitorNative()) return;

    let cancelled = false;
    const handles: ListenerHandle[] = [];

    const handleIncomingUrl = (url: string) => {
      if (!url) return;
      try {
        const parsed = new URL(url);
        const isAuthDeepLink =
          parsed.protocol === "com.lifesync.studio:" &&
          (parsed.host === "auth" || parsed.pathname.startsWith("/auth/callback"));

        if (isAuthDeepLink) {
          if (hasHandledAuthUrl(url)) {
            return;
          }
          markAuthUrlHandled(url);
          Browser.close().catch(() => {});

          const authError = parsed.searchParams.get("error");
          if (authError === "access_denied") {
            routerRef.current.replace("/login");
            return;
          }
          if (authError) {
            routerRef.current.replace("/auth/auth-code-error");
            return;
          }

          const callbackPath =
            parsed.host === "auth"
              ? `/auth${parsed.pathname}${parsed.search}`
              : `${parsed.pathname}${parsed.search}`;

          window.location.assign(callbackPath);
          return;
        }

        if (parsed.protocol === "com.lifesync.studio:" && parsed.host) {
          const targetPath = `/${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}${parsed.search}`;
          routerRef.current.push(targetPath);
          return;
        }

        if (parsed.pathname && parsed.pathname !== "/") {
          routerRef.current.push(`${parsed.pathname}${parsed.search}`);
        }
      } catch {
        // Ignore malformed deep links without logging sensitive params
      }
    };

    const registerAppListener = async <T,>(
      register: () => Promise<ListenerHandle>
    ) => {
      try {
        const handle = await register();
        if (cancelled) {
          await handle.remove().catch(() => {});
        } else {
          handles.push(handle);
        }
      } catch {
        // Ignore if App plugin is unavailable
      }
    };

    void registerAppListener(() =>
      App.addListener("backButton", ({ canGoBack }) => {
        // Priority 1: Close any open Radix Dialog / AlertDialog / Sheet / Popover / Menu
        const openOverlay = document.querySelector(
          '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [data-radix-popper-content-wrapper] [data-state="open"]'
        );
        if (openOverlay) {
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
          routerRef.current.back();
          return;
        }

        // Priority 4: Double-back confirmation on main dashboard / login
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          App.exitApp().catch(() => {});
        } else {
          lastBackPressRef.current = now;
          toastRef.current({
            title: "Press back again to exit",
            duration: 1800,
          });
        }
      })
    );

    void registerAppListener(() =>
      App.addListener("appStateChange", ({ isActive }) => {
        if (isActive === lastActiveRef.current) return;
        lastActiveRef.current = isActive;
        if (isActive) {
          window.dispatchEvent(new CustomEvent("lifesync:app-resumed"));
        } else {
          window.dispatchEvent(new CustomEvent("lifesync:app-paused"));
        }
      })
    );

    void registerAppListener(() =>
      App.addListener("appUrlOpen", ({ url }) => {
        handleIncomingUrl(url);
      })
    );

    // Handle cold-start deep links (e.g., OAuth redirect when app process was killed)
    App.getLaunchUrl()
      .then((launch) => {
        if (!cancelled && launch?.url) {
          handleIncomingUrl(launch.url);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      handles.forEach((h) => void h.remove().catch(() => {}));
    };
  }, []);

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

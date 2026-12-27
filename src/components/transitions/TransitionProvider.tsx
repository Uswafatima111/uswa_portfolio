"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { getInk, wait } from "@/lib/ink";

type Navigate = (href: string, from?: { x: number; y: number }) => void;

const TransitionContext = createContext<Navigate>(() => {});
export const useInkNavigation = () => useContext(TransitionContext);

/** Floods the page with ink, swaps the route while it is covered, then drains it. */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pending = useRef<string | null>(null);

  const navigate = useCallback<Navigate>(
    async (href, from) => {
      if (pending.current) return;
      const target = new URL(href, window.location.href);
      const ink = getInk();
      if (!ink || target.pathname === window.location.pathname) {
        router.push(href);
        return;
      }
      pending.current = href;
      router.prefetch(href);
      await ink.flood(from?.x ?? window.innerWidth / 2, from?.y ?? window.innerHeight / 2);
      router.push(href);
      // Never leave the page covered if a navigation fails.
      await wait(5000);
      if (pending.current === href) {
        pending.current = null;
        getInk()?.drain(window.innerWidth / 2, window.innerHeight / 2);
      }
    },
    [router],
  );

  // Tells the inline script in the head that the app has started.
  useEffect(() => {
    document.documentElement.dataset.live = "";
  }, []);

  useEffect(() => {
    if (!pending.current) return;
    pending.current = null;
    const timer = setTimeout(() => getInk()?.drain(window.innerWidth * 0.5, window.innerHeight * 0.4), 380);
    return () => clearTimeout(timer);
  }, [pathname]);

  return <TransitionContext.Provider value={navigate}>{children}</TransitionContext.Provider>;
}

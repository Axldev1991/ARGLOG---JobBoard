"use client";

import { ReactNode } from "react";

/**
 * Pass-through wrapper so scrolling runs natively on the browser's GPU
 * compositor thread without main-thread scroll-jacking latency.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

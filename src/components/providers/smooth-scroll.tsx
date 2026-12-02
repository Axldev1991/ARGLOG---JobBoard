"use client";

import { ReactLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isWorkspaceRoute =
    pathname?.startsWith("/admin") || pathname?.startsWith("/dashboard");

  if (isWorkspaceRoute) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.18,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
      }}
    >
      {children}
    </ReactLenis>
  );
}

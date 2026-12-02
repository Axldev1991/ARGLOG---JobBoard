"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function DashboardError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("[Dashboard ErrorBoundary]", error);
    }, [error]);

    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">
                Error en tu Panel
            </h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
                No pudimos cargar tu información en este momento. Intentá nuevamente.
            </p>
            <div className="flex gap-3">
                <Button onClick={reset}>Reintentar</Button>
                <Link href="/">
                    <Button variant="outline">Ir al Inicio</Button>
                </Link>
            </div>
        </div>
    );
}

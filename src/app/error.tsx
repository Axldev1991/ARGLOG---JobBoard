"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalSegmentError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("[App ErrorBoundary]", error);
    }, [error]);

    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">
                Ocurrió un error inesperado
            </h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
                No pudimos completar esta solicitud en este momento. Podés reintentar o volver al inicio.
            </p>
            <Button onClick={reset}>Reintentar</Button>
        </div>
    );
}

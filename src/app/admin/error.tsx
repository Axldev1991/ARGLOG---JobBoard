"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AdminError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("[Admin ErrorBoundary]", error);
    }, [error]);

    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">
                Error en el Panel de Administración
            </h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
                No pudimos cargar los datos del panel. Intentá recargar esta sección.
            </p>
            <div className="flex gap-3">
                <Button onClick={reset}>Reintentar</Button>
                <Link href="/admin/dashboard">
                    <Button variant="outline">Ir al Panel</Button>
                </Link>
            </div>
        </div>
    );
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { Logger } from "@/lib/logger";

function sanitizeFilenameSegment(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .toLowerCase();
}

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const session = await getSession();
    if (!session) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await context.params;
    const candidateId = Number(id);

    if (!Number.isInteger(candidateId) || candidateId <= 0) {
        return NextResponse.json({ error: "ID de candidato inválido" }, { status: 400 });
    }

    const isPrivileged = session.role === "admin" || session.role === "dev" || session.role === "company";
    const isOwner = session.role === "candidate" && session.id === candidateId;

    if (!isPrivileged && !isOwner) {
        return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
    }

    const candidate = await prisma.user.findUnique({
        where: { id: candidateId },
        select: {
            name: true,
            resumeUrl: true,
        },
    });

    if (!candidate || !candidate.resumeUrl) {
        return NextResponse.json({ error: "CV no encontrado" }, { status: 404 });
    }

    let parsedUrl: URL;
    try {
        parsedUrl = new URL(candidate.resumeUrl);
        if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
            return NextResponse.json({ error: "URL de CV inválida" }, { status: 400 });
        }
    } catch (error) {
        await Logger.warn("Invalid CV URL stored in DB", "API", { candidateId, error: error instanceof Error ? error.message : String(error) });
        return NextResponse.json({ error: "URL de CV inválida" }, { status: 400 });
    }

    try {
        const upstream = await fetch(parsedUrl.toString(), { cache: "no-store" });

        if (!upstream.ok || !upstream.body) {
            return NextResponse.json(
                { error: "No se pudo obtener el CV desde el almacenamiento" },
                { status: upstream.status === 404 ? 404 : 502 }
            );
        }

        const safeName = sanitizeFilenameSegment(candidate.name || "") || String(candidateId);
        const filename = `cv_${safeName}.pdf`;
        const forceDownload = request.nextUrl.searchParams.get("download") === "1";
        const disposition = forceDownload ? "attachment" : "inline";

        return new NextResponse(upstream.body, {
            status: 200,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `${disposition}; filename="${filename}"`,
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "private, no-store",
            },
        });
    } catch (error) {
        await Logger.error("Failed to stream CV from storage", "API", error, { candidateId });
        return NextResponse.json(
            { error: "Error al descargar el CV" },
            { status: 502 }
        );
    }
}

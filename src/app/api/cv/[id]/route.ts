import { NextRequest, NextResponse } from "next/server";
import cloudinary from "@/lib/cloudinary";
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

async function fetchSignedCloudinaryCv(publicId: string): Promise<Response | null> {
    const attempts: Array<{ resource_type: "raw" | "image"; format: string }> = [
        { resource_type: "raw", format: "" },
        { resource_type: "image", format: "pdf" },
    ];

    for (const attempt of attempts) {
        const signedUrl = cloudinary.utils.private_download_url(publicId, attempt.format, {
            resource_type: attempt.resource_type,
            type: "upload",
        });

        const res = await fetch(signedUrl, { cache: "no-store" });
        if (res.ok && res.body) {
            return res;
        }
    }

    return null;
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
            resumePublicId: true,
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
        await Logger.warn("Invalid CV URL stored in DB", "API", {
            candidateId,
            error: error instanceof Error ? error.message : String(error),
        });
        return NextResponse.json({ error: "URL de CV inválida" }, { status: 400 });
    }

    try {
        let upstream = await fetch(parsedUrl.toString(), { cache: "no-store" });

        if ((!upstream.ok || !upstream.body) && candidate.resumePublicId) {
            const signedResponse = await fetchSignedCloudinaryCv(candidate.resumePublicId);
            if (signedResponse) {
                upstream = signedResponse;
            }
        }

        if (!upstream.ok || !upstream.body) {
            await Logger.error("CV storage fetch failed", "API", new Error(`Upstream HTTP ${upstream.status}`), {
                candidateId,
                upstreamStatus: upstream.status,
                hasPublicId: Boolean(candidate.resumePublicId),
            });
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

"use server"

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { Logger } from "@/lib/logger";
import { canWithdrawApplication } from "@/domains/applications/rules";

export async function withdrawApplication(applicationId: number) {
    const session = await getSession();

    if (!session) {
        return { error: "No autorizado" };
    }

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        return { error: "ID de postulación inválido" };
    }

    try {
        // 1. Verificar que la postulación exista y pertenezca al usuario
        const application = await prisma.application.findUnique({
            where: { id: applicationId }
        });

        if (!application) {
            return { error: "Postulación no encontrada" };
        }

        const decision = canWithdrawApplication({
            applicationUserId: application.userId,
            actorUserId: session.id,
            status: application.status,
        });

        if (!decision.allowed) {
            return { error: decision.reason };
        }

        // 3. Eliminar
        await prisma.application.delete({
            where: { id: applicationId }
        });

        revalidatePath("/dashboard");
        revalidatePath(`/jobs/${application.jobId}`); // Refrescar el detalle de la oferta también

        return { success: true };

    } catch (error) {
        await Logger.error("Error al retirar postulación", "SERVER_ACTION", error, {
            applicationId,
            userId: session.id,
        });
        return { error: "Error al retirar la postulación" };
    }
}

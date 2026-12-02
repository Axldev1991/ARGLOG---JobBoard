"use server"

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { JobSchema } from "@/lib/schemas";
import { revalidatePath } from "next/cache";
import { formatZodErrors, ActionResponse } from "@/lib/actions";
import { Logger } from "@/lib/logger";

export async function createJob(prevState: unknown, formData: FormData): Promise<ActionResponse> {
    const session = await getSession();

    if (!session || (session.role !== "company" && session.role !== "dev")) {
        return { success: false, message: "No autorizado" };
    }

    try {
        const rawData = Object.fromEntries(formData.entries());
        
        // El JobForm envía los tags como JSON stringificado en un input oculto
        const tagsJson = formData.get("tags") as string;
        const tagIds = tagsJson ? JSON.parse(tagsJson) : [];

        const validated = JobSchema.safeParse({
            ...rawData,
            tagIds,
        });

        if (!validated.success) {
            return { 
                success: false, 
                message: "Por favor, revisa los errores en el formulario", 
                errors: formatZodErrors(validated.error) 
            };
        }

        // Extraemos tagIds para manejar la conexión de Prisma por separado
        const { tagIds: validatedTagIds, ...jobData } = validated.data;

        const job = await prisma.job.create({
            data: {
                ...jobData,
                authorId: session.id,
                status: "PUBLISHED",
                tags: {
                    connect: validatedTagIds.map((id: number) => ({ id })),
                },
            },
        });
        
        revalidatePath("/");
        revalidatePath("/dashboard");

        return { 
            success: true, 
            message: "Oferta creada con éxito",
            data: { id: job.id } 
        };
    } catch (error) {
        await Logger.error("Error al crear oferta", "SERVER_ACTION", error, { userId: session.id });
        return { success: false, message: "Ocurrió un error inesperado al procesar la solicitud" };
    }
}
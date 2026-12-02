"use server"

import { prisma } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { requireAdminAction } from "@/lib/auth-guard"
import { Logger } from "@/lib/logger"
import { z } from "zod"

const createTagSchema = z.object({
    name: z.string().trim().min(1, "El nombre es requerido").max(50, "Máximo 50 caracteres"),
    type: z.string().trim().min(1).max(30).default("tech"),
});

/**
 * Creates a new tag in the database.
 * Enforces admin authorization and handles unique constraint violations.
 */
export async function createTag(formData: FormData) {
    await requireAdminAction();

    const parsed = createTagSchema.safeParse({
        name: formData.get("name"),
        type: formData.get("type") || "tech",
    });

    if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message || "Datos inválidos" };
    }

    try {
        await prisma.tag.create({
            data: {
                name: parsed.data.name,
                type: parsed.data.type,
            }
        });

        revalidatePath("/admin/dashboard");
        return { success: true };
    } catch (error) {
        await Logger.error("createTag failed", "SERVER_ACTION", error, { name: parsed.data.name });
        return { error: "No se pudo crear el tag" };
    }
}

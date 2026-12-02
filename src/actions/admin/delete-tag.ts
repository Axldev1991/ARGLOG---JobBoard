"use server"

import { prisma } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { requireAdminAction } from "@/lib/auth-guard"
import { Logger } from "@/lib/logger"

/**
 * Deletes a tag by its ID.
 * Restricted to admin users only.
 */
export async function deleteTag(tagId: number) {
    await requireAdminAction();

    if (!Number.isInteger(tagId) || tagId <= 0) {
        return { error: "ID de tag inválido" };
    }

    try {
        await prisma.tag.delete({
            where: { id: tagId }
        });

        revalidatePath("/admin/dashboard");
        return { success: true };
    } catch (error) {
        await Logger.error("deleteTag failed", "SERVER_ACTION", error, { tagId });
        return { error: "No se pudo eliminar el tag" };
    }
}

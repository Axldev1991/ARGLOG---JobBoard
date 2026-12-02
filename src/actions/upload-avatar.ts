"use server"

import cloudinary from "@/lib/cloudinary";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { Logger } from "@/lib/logger";
import { ActionResponse } from "@/lib/actions"

/**
 * 🎨 SERVER ACTION: UPLOAD AVATAR
 * Sube la imagen de perfil recortada a Cloudinary y actualiza el usuario.
 */
export async function uploadAvatar(formData: FormData): Promise<ActionResponse<{ url: string }>> {
    const session = await getSession();
    if (!session) return { success: false, message: "No autorizado" };

    const file = formData.get("avatar") as File;
    if (!file) return { success: false, message: "No se encontró el archivo" };

    try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const uploadResult = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: "avatars",
                    public_id: `avatar_${session.id}`,
                    overwrite: true,
                    resource_type: "image",
                    access_mode: 'public',
                    transformation: [
                        { width: 400, height: 400, crop: "fill", gravity: "face" },
                        { quality: "auto", fetch_format: "auto" }
                    ]
                },
                (error, result) => {
                    if (error) reject(error);
                    else if (!result) reject(new Error("Cloudinary upload failed: No result"));
                    else resolve(result as { secure_url: string; public_id: string });
                }
            );
            uploadStream.end(buffer);
        });

        // Actualizamos la base de datos
        await prisma.user.update({
            where: { id: session.id },
            data: {
                avatarUrl: uploadResult.secure_url,
                avatarPublicId: uploadResult.public_id
            }
        });

        revalidatePath("/", "layout");
        revalidatePath("/dashboard");
        return { success: true, message: "Imagen de perfil actualizada", data: { url: uploadResult.secure_url } };
        
    } catch (error) {
        await Logger.error("Upload Avatar Error", "SERVER_ACTION", error, { userId: session.id });
        return { success: false, message: "Error al subir la imagen" };
    }
}

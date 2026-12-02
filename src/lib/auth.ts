import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

function getJwtSecret(): Uint8Array {
    const rawSecret = process.env.SESSION_SECRET;
    if (!rawSecret) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("SESSION_SECRET must be set in production");
        }
        return new TextEncoder().encode("dev_only_iron_dome_secret_not_for_production");
    }
    return new TextEncoder().encode(rawSecret);
}

export interface SessionPayload {
    id: number;
    role: "candidate" | "company" | "admin" | "dev";
    name: string;
}

// 🧠 FIRMAR TOKEN
export async function signJWT(payload: SessionPayload) {
    return new SignJWT({ ...payload })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("2h") // Sesión de 2 horas
        .sign(getJwtSecret());
}

// 🧠 VERIFICAR TOKEN
export async function verifyJWT(token: string) {
    try {
        const { payload } = await jwtVerify(token, getJwtSecret(), {
            algorithms: ["HS256"],
        });
        return payload as unknown as SessionPayload;
    } catch (_error) {
        return null;
    }
}

// 🧠 UTILIDAD RBAC (Role Based Access Control)
// Esta función envuelve la lógica de autorización
export async function requireRole(allowedRoles: SessionPayload["role"][]) {
    const cookieStore = await cookies();
    const token = cookieStore.get("user_session")?.value;

    if (!token) {
        redirect("/login");
    }

    const payload = await verifyJWT(token);

    if (!payload || !allowedRoles.includes(payload.role)) {
        // Podríamos redirigir o lanzar un error específico
        throw new Error("No autorizado: Permisos insuficientes");
    }

    return payload;
}

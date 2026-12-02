export type CompanyReviewDecision = { allowed: true } | { allowed: false; reason: string };

export function canReviewCompany({
    role,
    status,
}: {
    role: string;
    status: string;
}): CompanyReviewDecision {
    if (role !== "company") {
        return { allowed: false, reason: "El usuario no es una empresa" };
    }

    if (status !== "PENDING") {
        return { allowed: false, reason: "La empresa no está pendiente de aprobación" };
    }

    return { allowed: true };
}

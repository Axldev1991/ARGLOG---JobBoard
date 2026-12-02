export interface ApplyEligibilityInput {
    profileComplete: boolean;
    alreadyApplied: boolean;
    jobStatus: string;
    expiresAt: Date | string | null;
    now?: Date;
}

export type RuleDecision = { allowed: true } | { allowed: false; reason: string };

export function canApplyToJob({
    profileComplete,
    alreadyApplied,
    jobStatus,
    expiresAt,
    now = new Date(),
}: ApplyEligibilityInput): RuleDecision {
    if (!profileComplete) {
        return {
            allowed: false,
            reason: "Tu perfil está incompleto. Sube tu CV y completa tu info en el Dashboard.",
        };
    }

    if (alreadyApplied) {
        return {
            allowed: false,
            reason: "Ya te has postulado a esta oferta anteriormente.",
        };
    }

    if (jobStatus !== "PUBLISHED") {
        return {
            allowed: false,
            reason: "Esta oferta ya no está recibiendo postulaciones.",
        };
    }

    if (expiresAt && new Date(expiresAt) < now) {
        return {
            allowed: false,
            reason: "Esta oferta ha expirado.",
        };
    }

    return { allowed: true };
}

export function canWithdrawApplication({
    applicationUserId,
    actorUserId,
    status,
}: {
    applicationUserId: number;
    actorUserId: number;
    status: string;
}): RuleDecision {
    if (applicationUserId !== actorUserId) {
        return {
            allowed: false,
            reason: "No tienes permiso para realizar esta acción",
        };
    }

    if (status !== "PENDING") {
        return {
            allowed: false,
            reason: "No puedes retirar una postulación que ya ha sido procesada.",
        };
    }

    return { allowed: true };
}

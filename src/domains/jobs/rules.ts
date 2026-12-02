export type JobStatus = "PUBLISHED" | "PAUSED" | "CLOSED";

const VALID_JOB_STATUSES: ReadonlySet<JobStatus> = new Set([
    "PUBLISHED",
    "PAUSED",
    "CLOSED",
]);

export function isValidJobStatus(status: unknown): status is JobStatus {
    return typeof status === "string" && VALID_JOB_STATUSES.has(status as JobStatus);
}

export function canManageJob({
    authorId,
    actorId,
    actorRole,
}: {
    authorId: number;
    actorId: number;
    actorRole: string;
}): boolean {
    if (actorId === authorId) return true;
    return actorRole === "admin" || actorRole === "dev";
}

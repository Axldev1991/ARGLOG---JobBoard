import { Prisma } from "@prisma/client";

export type AdminView = "companies" | "candidates" | "tags" | "jobs";

export const ADMIN_PAGE_SIZE = 20;

const VALID_VIEWS: ReadonlySet<AdminView> = new Set([
    "companies",
    "candidates",
    "tags",
    "jobs",
]);

export function normalizeAdminView(raw?: string): AdminView {
    if (raw && VALID_VIEWS.has(raw as AdminView)) {
        return raw as AdminView;
    }
    return "companies";
}

export function normalizePage(raw?: string): number {
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1) {
        return 1;
    }
    return parsed;
}

export function buildCompanyWhere(q: string): Prisma.UserWhereInput {
    const trimmed = q.trim();
    if (!trimmed) return { role: "company" };
    return {
        role: "company",
        OR: [
            { name: { contains: trimmed, mode: "insensitive" } },
            { email: { contains: trimmed, mode: "insensitive" } },
            { companyProfile: { legalName: { contains: trimmed, mode: "insensitive" } } },
        ],
    };
}

export function buildCandidateWhere(q: string): Prisma.UserWhereInput {
    const trimmed = q.trim();
    if (!trimmed) return { role: "candidate" };
    return {
        role: "candidate",
        OR: [
            { name: { contains: trimmed, mode: "insensitive" } },
            { email: { contains: trimmed, mode: "insensitive" } },
            { headline: { contains: trimmed, mode: "insensitive" } },
            { city: { contains: trimmed, mode: "insensitive" } },
        ],
    };
}

export function buildTagWhere(q: string): Prisma.TagWhereInput {
    const trimmed = q.trim();
    if (!trimmed) return {};
    return { name: { contains: trimmed, mode: "insensitive" } };
}

export function buildJobWhere(q: string): Prisma.JobWhereInput {
    const trimmed = q.trim();
    if (!trimmed) return {};
    return {
        OR: [
            { title: { contains: trimmed, mode: "insensitive" } },
            { description: { contains: trimmed, mode: "insensitive" } },
            {
                author: {
                    OR: [
                        { name: { contains: trimmed, mode: "insensitive" } },
                        { companyProfile: { legalName: { contains: trimmed, mode: "insensitive" } } },
                    ],
                },
            },
        ],
    };
}

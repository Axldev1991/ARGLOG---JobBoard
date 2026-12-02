"use server";

import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/session";
import { Logger } from "@/lib/logger";

export interface SearchCandidatesParams {
    query?: string;
    tagIds?: number[];
    page?: number;
    pageSize?: number;
}

export async function searchCandidates(params: SearchCandidatesParams) {
    const session = await getSession();
    if (!session || !["company", "admin", "dev"].includes(session.role)) {
        throw new Error("No autorizado");
    }

    if (session.role === "company") {
        const companyUser = await prisma.user.findUnique({
            where: { id: session.id },
            select: { status: true },
        });
        if (!companyUser || companyUser.status !== "ACTIVE") {
            throw new Error("Tu cuenta de empresa debe estar activa para buscar candidatos");
        }
    }

    const {
        query,
        tagIds = [],
        page = 1,
        pageSize = 10,
    } = params;

    const safePage = Math.max(1, Math.floor(page));
    const safePageSize = Math.min(50, Math.max(1, Math.floor(pageSize)));

    const whereClause: Prisma.UserWhereInput = {
        role: "candidate",
        AND: [
            query
                ? {
                    OR: [
                        { name: { contains: query, mode: "insensitive" } },
                        { headline: { contains: query, mode: "insensitive" } },
                        { bio: { contains: query, mode: "insensitive" } },
                    ],
                }
                : {},
            tagIds.length > 0
                ? {
                    tags: {
                        some: {
                            id: { in: tagIds }
                        }
                    }
                }
                : {},
        ],
    };

    try {
        const [candidates, total] = await Promise.all([
            prisma.user.findMany({
                where: whereClause,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    headline: true,
                    city: true,
                    bio: true,
                    linkedin: true,
                    resumeUrl: true,
                    tags: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
                skip: (safePage - 1) * safePageSize,
                take: safePageSize,
            }),
            prisma.user.count({ where: whereClause }),
        ]);

        return { candidates, total };
    } catch (error) {
        await Logger.error("Error searching candidates", "SERVER_ACTION", error, { userId: session.id });
        throw error;
    }
}

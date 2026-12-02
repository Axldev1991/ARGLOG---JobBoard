import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetSession, mockFindUnique, mockFindMany, mockCount, mockLoggerError } = vi.hoisted(() => ({
    mockGetSession: vi.fn(),
    mockFindUnique: vi.fn(),
    mockFindMany: vi.fn(),
    mockCount: vi.fn(),
    mockLoggerError: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
    getSession: mockGetSession,
}));

vi.mock("@/lib/db", () => ({
    prisma: {
        user: {
            findUnique: mockFindUnique,
            findMany: mockFindMany,
            count: mockCount,
        },
    },
}));

vi.mock("@/lib/logger", () => ({
    Logger: {
        error: mockLoggerError,
    },
}));

import { searchCandidates } from "./search-candidates";

describe("searchCandidates", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("rejects unauthenticated callers", async () => {
        mockGetSession.mockResolvedValue(null);
        await expect(searchCandidates({ query: "chofer" })).rejects.toThrow("No autorizado");
    });

    it("rejects candidate role callers", async () => {
        mockGetSession.mockResolvedValue({ id: 5, role: "candidate", name: "Cand" });
        await expect(searchCandidates({ query: "chofer" })).rejects.toThrow("No autorizado");
    });

    it("rejects pending company accounts", async () => {
        mockGetSession.mockResolvedValue({ id: 20, role: "company", name: "Empresa" });
        mockFindUnique.mockResolvedValue({ status: "PENDING" });
        await expect(searchCandidates({ query: "chofer" })).rejects.toThrow(
            "Tu cuenta de empresa debe estar activa para buscar candidatos"
        );
    });

    it("queries with explicit select (no password) for active company", async () => {
        mockGetSession.mockResolvedValue({ id: 20, role: "company", name: "Empresa" });
        mockFindUnique.mockResolvedValue({ status: "ACTIVE" });
        mockFindMany.mockResolvedValue([{ id: 1, name: "Ana", email: "ana@test.com", tags: [] }]);
        mockCount.mockResolvedValue(1);

        const res = await searchCandidates({ query: "ana", page: 1, pageSize: 10 });

        expect(res).toEqual({
            candidates: [{ id: 1, name: "Ana", email: "ana@test.com", tags: [] }],
            total: 1,
        });
        const findManyCall = mockFindMany.mock.calls[0][0];
        expect(findManyCall.select).toBeDefined();
        expect(findManyCall.select.password).toBeUndefined();
    });
});

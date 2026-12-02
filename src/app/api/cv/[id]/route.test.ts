import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetSession, mockFindUnique, mockLoggerError, mockLoggerWarn } = vi.hoisted(() => ({
    mockGetSession: vi.fn(),
    mockFindUnique: vi.fn(),
    mockLoggerError: vi.fn(),
    mockLoggerWarn: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
    getSession: mockGetSession,
}));

vi.mock("@/lib/db", () => ({
    prisma: {
        user: {
            findUnique: mockFindUnique,
        },
    },
}));

vi.mock("@/lib/logger", () => ({
    Logger: {
        error: mockLoggerError,
        warn: mockLoggerWarn,
    },
}));

import { GET } from "./route";

describe("GET /api/cv/[id]", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("returns 401 when unauthenticated", async () => {
        mockGetSession.mockResolvedValue(null);
        const req = new NextRequest("http://localhost:3000/api/cv/5");
        const res = await GET(req, { params: Promise.resolve({ id: "5" }) });
        expect(res.status).toBe(401);
    });

    it("returns 400 for invalid candidate id", async () => {
        mockGetSession.mockResolvedValue({ id: 1, role: "admin", name: "Admin" });
        const req = new NextRequest("http://localhost:3000/api/cv/abc");
        const res = await GET(req, { params: Promise.resolve({ id: "abc" }) });
        expect(res.status).toBe(400);
    });

    it("returns 403 when a candidate requests another candidate's CV", async () => {
        mockGetSession.mockResolvedValue({ id: 10, role: "candidate", name: "Juan" });
        const req = new NextRequest("http://localhost:3000/api/cv/99");
        const res = await GET(req, { params: Promise.resolve({ id: "99" }) });
        expect(res.status).toBe(403);
    });

    it("returns 404 when candidate has no resumeUrl", async () => {
        mockGetSession.mockResolvedValue({ id: 1, role: "dev", name: "Axel" });
        mockFindUnique.mockResolvedValue({ name: "María", resumeUrl: null });
        const req = new NextRequest("http://localhost:3000/api/cv/7");
        const res = await GET(req, { params: Promise.resolve({ id: "7" }) });
        expect(res.status).toBe(404);
    });

    it("streams PDF inline with sanitized .pdf filename for admin/dev", async () => {
        mockGetSession.mockResolvedValue({ id: 1, role: "dev", name: "Axel" });
        mockFindUnique.mockResolvedValue({
            name: "María José Pérez",
            resumeUrl: "https://res.cloudinary.com/demo/raw/upload/cvs/cv_7",
        });

        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), { status: 200 })
            )
        );

        const req = new NextRequest("http://localhost:3000/api/cv/7");
        const res = await GET(req, { params: Promise.resolve({ id: "7" }) });

        expect(res.status).toBe(200);
        expect(res.headers.get("Content-Type")).toBe("application/pdf");
        expect(res.headers.get("Content-Disposition")).toBe('inline; filename="cv_maria_jose_perez.pdf"');
    });

    it("sets attachment disposition when download=1 is requested", async () => {
        mockGetSession.mockResolvedValue({ id: 7, role: "candidate", name: "María" });
        mockFindUnique.mockResolvedValue({
            name: "María",
            resumeUrl: "https://res.cloudinary.com/demo/raw/upload/cvs/cv_7",
        });

        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), { status: 200 })
            )
        );

        const req = new NextRequest("http://localhost:3000/api/cv/7?download=1");
        const res = await GET(req, { params: Promise.resolve({ id: "7" }) });

        expect(res.status).toBe(200);
        expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="cv_maria.pdf"');
    });
});

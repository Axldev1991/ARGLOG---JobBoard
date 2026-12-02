import { describe, expect, it } from "vitest";
import {
    buildCandidateWhere,
    buildCompanyWhere,
    buildJobWhere,
    buildTagWhere,
    normalizeAdminView,
    normalizePage,
} from "./dashboard-queries";

describe("admin dashboard query builders", () => {
    it("normalizes unknown admin views to companies", () => {
        expect(normalizeAdminView(undefined)).toBe("companies");
        expect(normalizeAdminView("unknown")).toBe("companies");
        expect(normalizeAdminView("candidates")).toBe("candidates");
        expect(normalizeAdminView("tags")).toBe("tags");
        expect(normalizeAdminView("jobs")).toBe("jobs");
    });

    it("normalizes invalid page numbers to 1", () => {
        expect(normalizePage(undefined)).toBe(1);
        expect(normalizePage("0")).toBe(1);
        expect(normalizePage("-3")).toBe(1);
        expect(normalizePage("1.5")).toBe(1);
        expect(normalizePage("abc")).toBe(1);
        expect(normalizePage("3")).toBe(3);
    });

    it("builds trimmed Prisma where clauses without empty ORs", () => {
        expect(buildCompanyWhere("   ")).toEqual({ role: "company" });
        expect(buildCandidateWhere("")).toEqual({ role: "candidate" });
        expect(buildTagWhere("")).toEqual({});
        expect(buildJobWhere("")).toEqual({});

        expect(buildCompanyWhere("  arlog  ")).toMatchObject({
            role: "company",
            OR: [
                { name: { contains: "arlog", mode: "insensitive" } },
                { email: { contains: "arlog", mode: "insensitive" } },
                { companyProfile: { legalName: { contains: "arlog", mode: "insensitive" } } },
            ],
        });
    });
});

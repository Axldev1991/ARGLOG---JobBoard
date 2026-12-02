import { describe, expect, it } from "vitest";
import { canApplyToJob, canWithdrawApplication } from "./rules";

describe("applications domain rules", () => {
    it("blocks application when profile is incomplete", () => {
        const res = canApplyToJob({
            profileComplete: false,
            alreadyApplied: false,
            jobStatus: "PUBLISHED",
            expiresAt: null,
        });
        expect(res.allowed).toBe(false);
    });

    it("blocks duplicate applications", () => {
        const res = canApplyToJob({
            profileComplete: true,
            alreadyApplied: true,
            jobStatus: "PUBLISHED",
            expiresAt: null,
        });
        expect(res.allowed).toBe(false);
    });

    it("blocks non-published or expired jobs", () => {
        expect(
            canApplyToJob({
                profileComplete: true,
                alreadyApplied: false,
                jobStatus: "PAUSED",
                expiresAt: null,
            }).allowed
        ).toBe(false);

        expect(
            canApplyToJob({
                profileComplete: true,
                alreadyApplied: false,
                jobStatus: "PUBLISHED",
                expiresAt: new Date("2026-01-01"),
                now: new Date("2026-06-01"),
            }).allowed
        ).toBe(false);
    });

    it("allows valid applications", () => {
        expect(
            canApplyToJob({
                profileComplete: true,
                alreadyApplied: false,
                jobStatus: "PUBLISHED",
                expiresAt: new Date("2026-12-31"),
                now: new Date("2026-06-01"),
            })
        ).toEqual({ allowed: true });
    });

    it("enforces ownership and PENDING status for withdrawal", () => {
        expect(
            canWithdrawApplication({ applicationUserId: 10, actorUserId: 99, status: "PENDING" }).allowed
        ).toBe(false);
        expect(
            canWithdrawApplication({ applicationUserId: 10, actorUserId: 10, status: "ACCEPTED" }).allowed
        ).toBe(false);
        expect(
            canWithdrawApplication({ applicationUserId: 10, actorUserId: 10, status: "PENDING" })
        ).toEqual({ allowed: true });
    });
});

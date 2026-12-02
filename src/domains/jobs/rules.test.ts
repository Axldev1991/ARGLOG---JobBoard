import { describe, expect, it } from "vitest";
import { canManageJob, isValidJobStatus } from "./rules";

describe("jobs domain rules", () => {
    it("allows author, admin, and dev to manage a job", () => {
        expect(canManageJob({ authorId: 10, actorId: 10, actorRole: "company" })).toBe(true);
        expect(canManageJob({ authorId: 10, actorId: 1, actorRole: "admin" })).toBe(true);
        expect(canManageJob({ authorId: 10, actorId: 12, actorRole: "dev" })).toBe(true);
        expect(canManageJob({ authorId: 10, actorId: 99, actorRole: "company" })).toBe(false);
        expect(canManageJob({ authorId: 10, actorId: 99, actorRole: "candidate" })).toBe(false);
    });

    it("validates allowed job statuses", () => {
        expect(isValidJobStatus("PUBLISHED")).toBe(true);
        expect(isValidJobStatus("PAUSED")).toBe(true);
        expect(isValidJobStatus("CLOSED")).toBe(true);
        expect(isValidJobStatus("ARCHIVED")).toBe(false);
        expect(isValidJobStatus(null)).toBe(false);
    });
});

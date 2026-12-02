import { describe, expect, it } from "vitest";
import { canReviewCompany } from "./rules";

describe("companies domain rules", () => {
    it("allows reviewing only PENDING companies", () => {
        expect(canReviewCompany({ role: "company", status: "PENDING" })).toEqual({ allowed: true });
        expect(canReviewCompany({ role: "candidate", status: "PENDING" }).allowed).toBe(false);
        expect(canReviewCompany({ role: "company", status: "ACTIVE" }).allowed).toBe(false);
        expect(canReviewCompany({ role: "company", status: "REJECTED" }).allowed).toBe(false);
    });
});

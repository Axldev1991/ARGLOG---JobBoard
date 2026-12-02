import { describe, expect, it } from "vitest";
import {
    ApplyJobSchema,
    JobSchema,
    LoginSchema,
    RegisterCompanySchema,
    UpdatePasswordSchema,
} from "./schemas";

describe("Zod boundary schemas", () => {
    it("validates LoginSchema with email or CUIT", () => {
        expect(LoginSchema.safeParse({ identifier: "user@test.com", password: "secret123" }).success).toBe(true);
        expect(LoginSchema.safeParse({ identifier: "20304050607", password: "secret123" }).success).toBe(true);
        expect(LoginSchema.safeParse({ identifier: "", password: "123" }).success).toBe(false);
    });

    it("validates JobSchema and transforms expiresAt", () => {
        const valid = JobSchema.safeParse({
            title: "Operador Logístico Sr",
            description: "Buscamos operador con experiencia en depósitos y WMS.",
            category: "Operaciones",
            modality: "Presencial",
            location: "Buenos Aires",
            expiresAt: "2026-12-31",
            tagIds: [1, 2],
        });
        expect(valid.success).toBe(true);
        if (valid.success) {
            expect(valid.data.expiresAt).toBeInstanceOf(Date);
            expect(valid.data.salary).toBe("A convenir");
        }
    });

    it("rejects mismatched password confirmation in UpdatePasswordSchema", () => {
        const result = UpdatePasswordSchema.safeParse({
            currentPassword: "oldPassword1",
            newPassword: "newPassword1",
            confirmPassword: "differentPassword",
        });
        expect(result.success).toBe(false);
    });

    it("coerces numeric jobId in ApplyJobSchema", () => {
        const result = ApplyJobSchema.safeParse({ jobId: "42" });
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.jobId).toBe(42);
        }
        expect(ApplyJobSchema.safeParse({ jobId: "0" }).success).toBe(false);
    });

    it("validates RegisterCompanySchema CUIT bounds", () => {
        expect(
            RegisterCompanySchema.safeParse({
                legalName: "Logística Sur S.A.",
                email: "rrhh@logisticasur.com",
                password: "password123",
                cuit: "30-71234567-9",
            }).success
        ).toBe(true);

        expect(
            RegisterCompanySchema.safeParse({
                legalName: "A",
                email: "bad",
                password: "123",
                cuit: "123",
            }).success
        ).toBe(false);
    });
});

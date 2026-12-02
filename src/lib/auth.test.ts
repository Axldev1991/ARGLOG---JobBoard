import { afterEach, describe, expect, it, vi } from "vitest";
import { signJWT, verifyJWT } from "./auth";

describe("auth JWT helpers", () => {
    const originalEnv = process.env.NODE_ENV;
    const originalSecret = process.env.SESSION_SECRET;

    afterEach(() => {
        vi.unstubAllEnvs();
        if (originalSecret === undefined) {
            delete process.env.SESSION_SECRET;
        } else {
            process.env.SESSION_SECRET = originalSecret;
        }
        vi.stubEnv("NODE_ENV", originalEnv ?? "test");
    });

    it("signs and verifies a valid session payload", async () => {
        vi.stubEnv("SESSION_SECRET", "test-secret-key-for-vitest");
        const token = await signJWT({ id: 12, role: "dev", name: "Axel" });
        const payload = await verifyJWT(token);

        expect(payload).toMatchObject({ id: 12, role: "dev", name: "Axel" });
    });

    it("returns null for tampered or invalid tokens", async () => {
        vi.stubEnv("SESSION_SECRET", "test-secret-key-for-vitest");
        expect(await verifyJWT("not.a.valid.token")).toBeNull();
    });

    it("fails fast in production when SESSION_SECRET is missing", async () => {
        delete process.env.SESSION_SECRET;
        vi.stubEnv("NODE_ENV", "production");

        await expect(signJWT({ id: 1, role: "admin", name: "Admin" })).rejects.toThrow(
            "SESSION_SECRET must be set in production"
        );
    });
});

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
    prisma: {
        systemLog: {
            create: vi.fn().mockResolvedValue({}),
        },
    },
}));

import { Logger } from "./logger";

describe("Logger", () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    it("emits structured JSON to console.error in production", async () => {
        vi.stubEnv("NODE_ENV", "production");
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

        await Logger.error("DB failure", "API", new Error("connection lost"), { requestId: "r1" });

        expect(errorSpy).toHaveBeenCalledTimes(1);
        const payload = JSON.parse(String(errorSpy.mock.calls[0][0]));
        expect(payload).toMatchObject({
            level: "ERROR",
            source: "API",
            message: "DB failure",
            metadata: { requestId: "r1" },
            error: { name: "Error", message: "connection lost" },
        });
    });
});

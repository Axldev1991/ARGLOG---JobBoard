import { describe, expect, it } from "vitest";
import { isPdfMagicBytes } from "./validate-pdf";

describe("isPdfMagicBytes", () => {
    it("returns true for valid %PDF- header", () => {
        const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
        expect(isPdfMagicBytes(bytes)).toBe(true);
    });

    it("returns false for non-PDF payload", () => {
        const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
        expect(isPdfMagicBytes(pngHeader)).toBe(false);
    });

    it("returns false for truncated buffer", () => {
        expect(isPdfMagicBytes(new Uint8Array([0x25, 0x50]))).toBe(false);
    });
});

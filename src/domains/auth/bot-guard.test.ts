import { describe, expect, it } from "vitest";
import {
    evaluateBotSubmission,
    isDisposableEmailDomain,
    isSuspiciousName,
} from "./bot-guard";

describe("auth bot-guard", () => {
    it("flags filled honeypot field as bot", () => {
        expect(evaluateBotSubmission({ honeypot: "https://spam.test" })).toEqual({
            isBot: true,
            reason: "honeypot_filled",
        });
    });

    it("flags submissions faster than minElapsedMs as bot", () => {
        expect(
            evaluateBotSubmission({
                honeypot: "",
                renderedAt: "10000",
                nowMs: 10300,
                minElapsedMs: 800,
            })
        ).toEqual({
            isBot: true,
            reason: "submitted_too_fast",
        });
    });

    it("allows normal human submissions", () => {
        expect(
            evaluateBotSubmission({
                honeypot: "",
                renderedAt: "10000",
                nowMs: 12500,
                minElapsedMs: 800,
            })
        ).toEqual({ isBot: false });
    });

    it("detects gibberish bot names while allowing real names", () => {
        expect(isSuspiciousName("yJXGYQjjyOegJSBJg")).toBe(true);
        expect(isSuspiciousName("KcqgLpHMJQOVfgVPs")).toBe(true);
        expect(isSuspiciousName("test001")).toBe(true);
        expect(isSuspiciousName("María José Pérez")).toBe(false);
        expect(isSuspiciousName("Constantinople")).toBe(false);
    });

    it("detects known disposable/spam domains", () => {
        expect(isDisposableEmailDomain("bot@dongho.tv")).toBe(true);
        expect(isDisposableEmailDomain("bot@egiftsportal.com")).toBe(true);
        expect(isDisposableEmailDomain("juan@gmail.com")).toBe(false);
    });
});

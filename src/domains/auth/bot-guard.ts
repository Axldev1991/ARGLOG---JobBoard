const DISPOSABLE_DOMAINS = new Set([
    "dongho.tv",
    "egiftsportal.com",
    "mailinator.com",
    "tempmail.com",
    "guerrillamail.com",
    "10minutemail.com",
    "yopmail.com",
]);

export interface BotSubmissionInput {
    honeypot?: unknown;
    renderedAt?: unknown;
    nowMs?: number;
    minElapsedMs?: number;
}

export function evaluateBotSubmission({
    honeypot,
    renderedAt,
    nowMs = Date.now(),
    minElapsedMs = 800,
}: BotSubmissionInput): { isBot: boolean; reason?: string } {
    if (typeof honeypot === "string" && honeypot.trim().length > 0) {
        return { isBot: true, reason: "honeypot_filled" };
    }

    if (typeof renderedAt === "string" && renderedAt.trim().length > 0) {
        const parsedTs = Number(renderedAt);
        if (!Number.isFinite(parsedTs) || parsedTs <= 0 || nowMs - parsedTs < minElapsedMs) {
            return { isBot: true, reason: "submitted_too_fast" };
        }
    }

    return { isBot: false };
}

/**
 * Detects automated gibberish names (e.g. "yJXGYQjjyOegJSBJg") or names containing digits/URLs.
 */
export function isSuspiciousName(name: string): boolean {
    const trimmed = name.trim();
    if (!trimmed) return false;

    if (/[0-9]|https?:\/\/|www\./i.test(trimmed)) {
        return true;
    }

    // Single long word (>= 12 ASCII letters) with >= 3 uppercase/lowercase transitions
    if (/^[A-Za-z]{12,}$/.test(trimmed)) {
        let transitions = 0;
        for (let i = 1; i < trimmed.length; i++) {
            const prevUpper = trimmed[i - 1] >= "A" && trimmed[i - 1] <= "Z";
            const currUpper = trimmed[i] >= "A" && trimmed[i] <= "Z";
            if (prevUpper !== currUpper) transitions++;
        }
        if (transitions >= 3) {
            return true;
        }
    }

    return false;
}

export function isDisposableEmailDomain(email: string): boolean {
    const domain = email.trim().toLowerCase().split("@")[1] || "";
    return DISPOSABLE_DOMAINS.has(domain);
}

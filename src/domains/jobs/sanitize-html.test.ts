import { describe, expect, it } from "vitest";
import { sanitizeJobHtml } from "./sanitize-html";

describe("sanitizeJobHtml", () => {
    it("preserves safe rich-text formatting", () => {
        const input = "<p>Buscamos <strong>chofer</strong> con <em>registro</em>.</p><ul><li>Full-time</li></ul>";
        expect(sanitizeJobHtml(input)).toBe(input);
    });

    it("strips script, iframe, and style tags with their content", () => {
        const input = '<p>Hola</p><script>alert("xss")</script><iframe src="https://evil.test"></iframe><style>body{display:none}</style>';
        expect(sanitizeJobHtml(input)).toBe("<p>Hola</p>");
    });

    it("strips inline event handlers and neutralizes javascript: URIs", () => {
        const input = '<a href="javascript:alert(1)" onclick="steal()">Click</a><img src="x" onerror=alert(2)>';
        const output = sanitizeJobHtml(input);
        expect(output).not.toContain("javascript:");
        expect(output).not.toContain("onclick");
        expect(output).not.toContain("onerror");
        expect(output).toContain('href="#"');
    });

    it("returns empty string for empty input", () => {
        expect(sanitizeJobHtml("")).toBe("");
    });
});

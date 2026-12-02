/**
 * Sanitizes rich-text HTML (e.g. Tiptap job descriptions) before rendering
 * with dangerouslySetInnerHTML. Strips dangerous tags, event handlers, and
 * unsafe URI schemes without altering legitimate formatting.
 */
export function sanitizeJobHtml(html: string): string {
    if (!html) return "";

    return html
        // Remove dangerous container tags and their contents
        .replace(/<\s*(script|style|iframe|object|embed|noscript|svg)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
        // Remove self-closing / unclosed dangerous tags
        .replace(/<\s*(script|style|iframe|object|embed|meta|link|base)\b[^>]*\/?>/gi, "")
        // Remove inline event handlers (onmouseover, onclick, onerror, etc.)
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        // Neutralize javascript:, vbscript:, and data: URIs in href/src
        .replace(
            /(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi,
            '$1=$2#$2'
        )
        .replace(
            /(href|src)\s*=\s*(?:javascript|vbscript|data):[^\s>]+/gi,
            '$1="#"'
        );
}

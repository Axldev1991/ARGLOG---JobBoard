const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

/**
 * Verifies that a binary payload starts with the PDF magic bytes (%PDF-).
 */
export function isPdfMagicBytes(bytes: Uint8Array): boolean {
    if (bytes.length < PDF_SIGNATURE.length) return false;
    return PDF_SIGNATURE.every((expectedByte, index) => bytes[index] === expectedByte);
}

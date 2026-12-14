const MAX_INVOICE_BYTES = 10 * 1024 * 1024;

export const invoiceLimit = MAX_INVOICE_BYTES;

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"]);

export function allowedInvoiceType(mime: string): boolean {
  return ALLOWED.has(mime);
}

/** Returns a safe image type, "heic" for iPhone photos we cannot show, or null. */
export function sniffImage(bytes: Uint8Array): string | null {
  if (bytes.byteLength < 12 || bytes.byteLength > MAX_INVOICE_BYTES) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "image/gif";
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  const brand = Buffer.from(bytes.subarray(4, 16)).toString("ascii");
  if (brand.startsWith("ftyp") && /heic|heix|hevc|heif|mif1/i.test(brand)) return "heic";
  return null;
}

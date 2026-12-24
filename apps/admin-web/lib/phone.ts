/**
 * Normalizes user-entered phone numbers to clean E.164 format.
 * Examples:
 *  "+1 555-010-0123" -> "+15550100123"
 *  "15550100123"     -> "+15550100123"
 *  "555-010-0123"    -> "+15550100123"
 */
export function normalizePhoneE164(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (trimmed.startsWith('+')) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  return `+${digits}`;
}

export function normalizeOtpCode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

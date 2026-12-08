export function normalizeWhatsAppPhone(phone) {
  if (typeof phone !== "string") return null;
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");

  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!trimmed.startsWith("+") && digits.length === 8) digits = `968${digits}`;

  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export function createWhatsAppLink(phone, message) {
  const digits = normalizeWhatsAppPhone(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function normalizeWhatsAppPhone(phone, defaultCountryCode = "+968") {
  if (typeof phone !== "string") return null;
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");

  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!trimmed.startsWith("+") && digits.length === 8) digits = `${defaultCountryCode.replace(/\D/g, "")}${digits}`;

  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export function createWhatsAppLink(phone, message, defaultCountryCode = "+968") {
  const digits = normalizeWhatsAppPhone(phone, defaultCountryCode);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

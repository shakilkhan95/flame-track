import { formatMaintenanceDate } from "./maintenance";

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
  return `https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(message)}`;
}

export function createReminderMessage(client, site, group, template, dateFormat = "d MMM yyyy") {
  const values = {
    clientName: client.name,
    buildingName: site.name,
    extinguisherType: group.extinguisherType,
    capacity: group.capacity,
    quantity: group.quantity,
    dueDate: formatMaintenanceDate(group.nextDueDate, dateFormat),
  };
  return template.replace(/\{\{([a-zA-Z]+)\}\}/g, (placeholder, key) => values[key] ?? placeholder);
}

const clientFields = ["id", "name", "company", "phone", "email", "sites", "status", "notes"];
const siteFields = ["id", "clientId", "name", "address", "mapLink", "extinguisherGroups", "status", "notes"];
const extinguisherGroupFields = [
  "id", "clientId", "siteId", "extinguisherType", "capacity", "quantity", "location",
  "lastServiceType", "lastServiceDate", "nextDueDate", "notes", "updatedAt", "archived",
];

function pickFields(record, fields) {
  return Object.fromEntries(fields.map(field => [field, record[field] ?? ""]));
}

export function escapeCSVCell(value) {
  const text = String(value ?? "");
  const formulaLike = /^[\t\r\n ]*[=+\-@]/.test(text);
  const internationalPhone = /^\s*\+\d/.test(text);
  const safeText = formulaLike && !internationalPhone ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function createCSV(headers, rows) {
  const headerRow = headers.map(header => escapeCSVCell(header.label)).join(",");
  const dataRows = rows.map(row => headers.map(header => escapeCSVCell(row[header.key])).join(","));
  return [headerRow, ...dataRows].join("\r\n");
}

export function getMuscatFilenameDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Muscat",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = type => parts.find(part => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function createFlameTrackBackup({ clients, sites, extinguisherGroups, technicianProfile, preferences }, exportedAt = new Date()) {
  return JSON.stringify({
    application: {
      name: "FlameTrack",
      description: "Fire Extinguisher Maintenance Tracker",
      version: "1.0.0",
    },
    exportedAt: exportedAt.toISOString(),
    technicianProfile: pickFields(technicianProfile, ["name", "phone", "email", "companyName"]),
    preferences: pickFields(preferences, [
      "defaultCountryCode", "allowInternationalNumbers", "timeZone", "dateFormat",
      "upcomingMaintenanceWindowDays", "whatsappMessageTemplate",
    ]),
    clients: clients.map(client => pickFields(client, clientFields)),
    sites: sites.map(site => pickFields(site, siteFields)),
    extinguisherGroups: extinguisherGroups.map(group => pickFields(group, extinguisherGroupFields)),
  }, null, 2);
}

export const clientCSVHeaders = [
  { key: "id", label: "Client ID" },
  { key: "name", label: "Client Name" },
  { key: "company", label: "Company" },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "sites", label: "Building Count" },
  { key: "status", label: "Status" },
  { key: "notes", label: "Notes" },
];

export const siteCSVHeaders = [
  { key: "id", label: "Building ID" },
  { key: "clientId", label: "Client ID" },
  { key: "name", label: "Building Name" },
  { key: "address", label: "Address" },
  { key: "mapLink", label: "Google Maps Link" },
  { key: "extinguisherGroups", label: "Extinguisher Group Count" },
  { key: "status", label: "Status" },
  { key: "notes", label: "Notes" },
];

export const extinguisherGroupCSVHeaders = [
  { key: "id", label: "Group ID" },
  { key: "clientId", label: "Client ID" },
  { key: "siteId", label: "Building ID" },
  { key: "extinguisherType", label: "Extinguisher Type" },
  { key: "capacity", label: "Capacity" },
  { key: "quantity", label: "Quantity" },
  { key: "location", label: "Location / Floor" },
  { key: "lastServiceType", label: "Latest Service Type" },
  { key: "lastServiceDate", label: "Latest Service Date" },
  { key: "nextDueDate", label: "Next Due Date" },
  { key: "notes", label: "Notes" },
  { key: "updatedAt", label: "Updated At" },
  { key: "archived", label: "Archived" },
];

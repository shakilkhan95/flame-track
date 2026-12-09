export const initialTechnicianProfile = {
  name: "Jordan Davis",
  phone: "+968 9214 6380",
  email: "jordan@flametrack.om",
  companyName: "FlameTrack Fire Safety",
};

export const defaultWhatsAppMessageTemplate = `Hello {{clientName}},

This is a reminder that maintenance is due for your fire extinguishers at {{buildingName}}.

Extinguisher Type: {{extinguisherType}}
Quantity: {{quantity}}
Due Date: {{dueDate}}

Please contact us to arrange the maintenance service.

Thank you.`;

export const initialPreferences = {
  defaultCountryCode: "+968",
  allowInternationalNumbers: true,
  timeZone: "Asia/Muscat",
  dateFormat: "d MMM yyyy",
  upcomingMaintenanceWindowDays: 30,
  whatsappMessageTemplate: defaultWhatsAppMessageTemplate,
};

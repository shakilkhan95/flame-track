import { initialSites } from "./sites";

const groupTypes = [
  { type: "Dry Powder", capacity: "6 KG" },
  { type: "CO2", capacity: "5 KG" },
  { type: "Foam", capacity: "9 L" },
  { type: "Water", capacity: "9 L" },
  { type: "Other", capacity: "2 KG" },
];

const dueDates = ["2026-12-07", "2026-12-08", "2026-12-18", "2027-02-15", null, "2027-06-01"];
const serviceTypes = ["Inspection", "Maintenance", "Refill", "Replacement"];

export const initialExtinguisherGroups = initialSites.flatMap((site, siteIndex) =>
  Array.from({ length: site.extinguisherGroups }, (_, groupIndex) => {
    const sequence = initialSites.slice(0, siteIndex).reduce((total, item) => total + item.extinguisherGroups, 0) + groupIndex;
    const template = groupTypes[(siteIndex + groupIndex) % groupTypes.length];
    return {
      id: 1001 + sequence,
      clientId: site.clientId,
      siteId: site.id,
      extinguisherType: template.type,
      capacity: template.capacity,
      quantity: 3 + ((siteIndex * 2 + groupIndex) % 10),
      location: ["Ground floor", `Floor ${1 + (groupIndex % 3)}`, "Service room"][groupIndex % 3],
      lastServiceType: serviceTypes[sequence % serviceTypes.length],
      lastServiceDate: sequence % 7 === 4 ? "" : ["2026-06-07", "2026-08-15", "2026-11-12"][sequence % 3],
      nextDueDate: dueDates[sequence % dueDates.length],
      notes: "",
      updatedAt: "2026-12-01T09:00:00.000Z",
      archived: false,
    };
  }),
);

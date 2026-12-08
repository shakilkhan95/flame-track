export const dashboardStats = [
  { label: "Total Clients", value: "24", detail: "+3 this month", icon: "users", tone: "blue" },
  { label: "Total Buildings", value: "38", detail: "Across 24 clients", icon: "building", tone: "violet" },
  { label: "Total Extinguishers", value: "486", detail: "Across all sites", icon: "extinguisher", tone: "green" },
  { label: "Overdue Maintenance", value: "3", detail: "Needs your attention", icon: "alert", tone: "orange" },
];

export const maintenanceSummary = [
  { label: "Overdue", count: 1, note: "Past due date", tone: "red" },
  { label: "Due today", count: 1, note: "Schedule service today", tone: "orange" },
  { label: "Upcoming", count: 1, note: "Within the next 30 days", tone: "blue" },
];

export const urgentGroups = [
  {
    client: "ABC Trading LLC",
    building: "Main Office",
    extinguisher: "Dry Powder",
    capacity: "6 KG",
    quantity: 8,
    dueDate: "2026-12-08",
    status: "Overdue",
  },
  {
    client: "Al Noor Building",
    building: "Commercial Block",
    extinguisher: "CO₂",
    capacity: "5 KG",
    quantity: 4,
    dueDate: "2026-12-08",
    status: "Due Today",
  },
  {
    client: "Modern Tech LLC",
    building: "Office Building",
    extinguisher: "Foam",
    capacity: "9 L",
    quantity: 6,
    dueDate: "2026-12-18",
    status: "Upcoming",
  },
];

export const navigation = [
  { label: "Dashboard", icon: "grid" },
  { label: "Clients", icon: "users" },
  { label: "Sites / Buildings", icon: "building" },
  { label: "Extinguishers", icon: "extinguisher" },
  { label: "Reminders", icon: "bell", count: "2" },
  { label: "Settings", icon: "settings" },
];

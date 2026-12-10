export function getMuscatToday() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Muscat", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = type => parts.find(part => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function subscribeToMuscatDate(onChange) {
  const interval = setInterval(onChange, 60_000);
  return () => clearInterval(interval);
}

export function getServerDateSnapshot() {
  return null;
}

export function isValidDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function getDaysUntilDue(dueDate, today = getMuscatToday()) {
  if (!isValidDateOnly(dueDate) || !isValidDateOnly(today)) return null;
  const [dueYear, dueMonth, dueDay] = dueDate.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = today.split("-").map(Number);
  const due = Date.UTC(dueYear, dueMonth - 1, dueDay);
  const current = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.round((due - current) / 86_400_000);
}

export function getMaintenanceStatus(dueDate, today = getMuscatToday(), upcomingWindowDays = 30) {
  const days = getDaysUntilDue(dueDate, today);
  if (days === null) return "Unscheduled";
  if (days < 0) return "Overdue";
  if (days === 0) return "Due Today";
  if (days <= upcomingWindowDays) return "Upcoming";
  return "Later";
}

export function matchesReminderCategory(category, daysUntilDue, upcomingWindowDays = 30) {
  if (category === "All Reminders") return true;
  if (daysUntilDue === null) return false;
  if (category === "Overdue") return daysUntilDue < 0;
  if (category === "Due Today") return daysUntilDue === 0;
  if (category === "Due in 7 Days") return daysUntilDue >= 0 && daysUntilDue <= 7;
  if (category === `Due in ${upcomingWindowDays} Days`) return daysUntilDue >= 0 && daysUntilDue <= upcomingWindowDays;
  return false;
}

export function getReminderCounts(reminders, upcomingWindowDays = 30) {
  return reminders.reduce((counts, reminder) => {
    const days = reminder.daysUntilDue;
    if (days !== null && days < 0) counts.overdue += 1;
    if (days === 0) counts.today += 1;
    if (days !== null && days >= 0 && days <= 7) counts.within7 += 1;
    if (days !== null && days >= 0 && days <= upcomingWindowDays) counts.withinWindow += 1;
    return counts;
  }, { overdue: 0, today: 0, within7: 0, withinWindow: 0 });
}

export function formatMaintenanceDate(value, dateFormat = "d MMM yyyy") {
  if (!value) return "Not scheduled";
  if (!isValidDateOnly(value)) return "Invalid date";
  const [year, month, day] = value.split("-").map(Number);
  if (dateFormat === "dd/MM/yyyy") return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
  if (dateFormat === "yyyy-MM-dd") return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

"use client";

import Link from "next/link";
import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import DashboardFrame, { Icon } from "../components/dashboard-frame";
import { useClients } from "../components/client-data-provider";
import {
  formatMaintenanceDate,
  getDaysUntilDue,
  getMaintenanceStatus,
  getMuscatToday,
  getReminderCounts,
  getServerDateSnapshot,
  matchesReminderCategory,
  subscribeToMuscatDate,
} from "../lib/maintenance";
import {
  createReminderMessage,
  createWhatsAppLink,
  normalizeWhatsAppPhone,
} from "../lib/whatsapp";

const maintenanceStatuses = [
  "Overdue",
  "Due Today",
  "Upcoming",
  "Later",
  "Unscheduled",
];
const extinguisherTypes = ["Dry Powder", "CO2", "Foam", "Water", "Other"];

function StatusBadge({ status }) {
  const tone =
    status === "Overdue"
      ? "red"
      : status === "Due Today"
        ? "orange"
        : status === "Upcoming"
          ? "blue"
          : status === "Later"
            ? "green"
            : "gray";
  return (
    <span className={`maintenance-badge ${tone}`}>
      <i />
      {status}
    </span>
  );
}

function SummaryCard({ label, value, tone, icon }) {
  return (
    <article className="reminder-summary-card">
      <span className={`summary-icon ${tone}`}>
        <Icon name={icon} size={18} />
      </span>
      <span className="summary-copy">
        <span>{label}</span>
        <strong>{value}</strong>
      </span>
    </article>
  );
}

function WhatsAppAction({
  client,
  site,
  group,
  messageTemplate,
  dateFormat,
  countryCode,
  compact = false,
}) {
  const phone = normalizeWhatsAppPhone(client.phone, countryCode);
  const link =
    phone && group.nextDueDate
      ? createWhatsAppLink(
          client.phone,
          createReminderMessage(
            client,
            site,
            group,
            messageTemplate,
            dateFormat,
          ),
          countryCode,
        )
      : null;
  const unavailableReason = !group.nextDueDate
    ? "Set a due date before preparing a reminder."
    : "Add a valid phone number to this client to use WhatsApp.";
  if (!link)
    return (
      <span className={`whatsapp-unavailable ${compact ? "compact" : ""}`}>
        <button
          type="button"
          disabled
          aria-label={`WhatsApp unavailable for ${client.name}`}
        >
          <Icon name="whatsapp" size={15} />
          {compact ? "WhatsApp" : "Open WhatsApp"}
        </button>
        <small>{unavailableReason}</small>
      </span>
    );
  return (
    <a
      className={`whatsapp-action ${compact ? "compact" : ""}`}
      href={link}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open a WhatsApp draft for ${client.name}`}
    >
      <Icon name="whatsapp" size={15} />
      {compact ? "WhatsApp" : "Open WhatsApp"}
    </a>
  );
}

function ClientGroupContent({ client, reminders, countryCode }) {
  const phoneValid = Boolean(normalizeWhatsAppPhone(client.phone, countryCode));
  return (
    <div className="reminder-client-heading">
      <span className="reminder-client-avatar">
        {client.name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase()}
      </span>
      <span className="reminder-client-copy">
        <Link href="/clients" aria-label={`View ${client.name} in Clients`}>
          {client.company || client.name}
        </Link>
        <small>
          {client.name} <i /> {client.phone || "No phone number"} <i />{" "}
          {reminders.length} {reminders.length === 1 ? "reminder" : "reminders"}
          {!phoneValid && <em>WhatsApp unavailable</em>}
        </small>
      </span>
      <Link className="directory-link" href="/clients">
        Client details <span>→</span>
      </Link>
    </div>
  );
}

function ClientGroupHeader({ client, reminders, countryCode }) {
  return (
    <tr className="reminder-client-group-row">
      <td colSpan={7}>
        <ClientGroupContent
          client={client}
          reminders={reminders}
          countryCode={countryCode}
        />
      </td>
    </tr>
  );
}

function ReminderRow({ reminder, onView, preferences }) {
  const { group, site, client, status } = reminder;
  return (
    <tr className="reminder-row">
      <td>
        <Link
          className="reminder-building-link"
          href="/sites"
          aria-label={`View ${site.name} in Sites`}
        >
          {site.name}
        </Link>
        <small className="reminder-address">{site.address}</small>
      </td>
      <td>
        <span className="reminder-type">
          {group.extinguisherType}
          <small>{group.capacity}</small>
        </span>
      </td>
      <td>
        <b className="reminder-quantity">{group.quantity}</b>
      </td>
      <td>
        {group.location || <span className="empty-value">Not specified</span>}
      </td>
      <td className="reminder-due-cell">
        {formatMaintenanceDate(group.nextDueDate, preferences.dateFormat)}
      </td>
      <td>
        <StatusBadge status={status} />
      </td>
      <td>
        <div className="reminder-actions">
          <button
            type="button"
            className="reminder-view-button"
            onClick={() => onView(reminder)}
            aria-label={`View ${group.extinguisherType} group details`}
          >
            Details
          </button>
          <WhatsAppAction
            client={client}
            site={site}
            group={group}
            messageTemplate={preferences.whatsappMessageTemplate}
            dateFormat={preferences.dateFormat}
            countryCode={preferences.defaultCountryCode}
            compact
          />
        </div>
      </td>
    </tr>
  );
}

function ReminderCard({ reminder, onView, preferences }) {
  const { group, site, client, status } = reminder;
  return (
    <article className="reminder-mobile-card">
      <div className="reminder-card-top">
        <span className="reminder-card-type">
          <span className="group-equipment-icon">
            <Icon name="extinguisher" size={16} />
          </span>
          <span>
            <b>{group.extinguisherType}</b>
            <small>
              {group.capacity} · {group.quantity} extinguishers
            </small>
          </span>
        </span>
        <StatusBadge status={status} />
      </div>
      <div className="reminder-card-site">
        <Link href="/sites">{site.name}</Link>
        <small>{site.address}</small>
      </div>
      <div className="reminder-card-client">
        <span>Client</span>
        <span>
          <Link href="/clients">{client.company || client.name}</Link>
          <small>
            {client.name} · {client.phone || "No phone number"}
          </small>
        </span>
      </div>
      <div className="reminder-card-details">
        <span>
          <small>Location / Floor</small>
          <b>{group.location || "Not specified"}</b>
        </span>
        <span>
          <small>Next due</small>
          <b>
            {formatMaintenanceDate(group.nextDueDate, preferences.dateFormat)}
          </b>
        </span>
      </div>
      <div className="reminder-card-actions">
        <button
          type="button"
          className="reminder-view-button"
          onClick={() => onView(reminder)}
        >
          View details
        </button>
        <WhatsAppAction
          client={client}
          site={site}
          group={group}
          messageTemplate={preferences.whatsappMessageTemplate}
          dateFormat={preferences.dateFormat}
          countryCode={preferences.defaultCountryCode}
          compact
        />
      </div>
    </article>
  );
}

function ReminderDetails({ reminder, onClose, preferences }) {
  const { group, site, client, status } = reminder;
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="client-modal details-modal reminder-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reminder-detail-title"
      >
        <header className="modal-header">
          <div className="details-person">
            <span className="site-icon large-site-icon">
              <Icon name="extinguisher" size={20} />
            </span>
            <div>
              <span className="modal-kicker">MAINTENANCE REMINDER</span>
              <h2 id="reminder-detail-title">
                {group.extinguisherType} · {group.capacity}
              </h2>
              <p>
                {group.quantity} extinguishers at {site.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close details"
          >
            ×
          </button>
        </header>
        <div className="detail-grid">
          <div>
            <span>Client</span>
            <Link href="/clients">{client.company || client.name}</Link>
          </div>
          <div>
            <span>Contact</span>
            <b>
              {client.name} · {client.phone || "No phone number"}
            </b>
          </div>
          <div className="detail-wide">
            <span>Site / building</span>
            <Link href="/sites">
              {site.name} · {site.address}
            </Link>
          </div>
          <div>
            <span>Location / floor</span>
            <b>{group.location || "Not specified"}</b>
          </div>
          <div>
            <span>Quantity</span>
            <b>{group.quantity} extinguishers</b>
          </div>
          <div>
            <span>Last service</span>
            <b>
              {group.lastServiceType || "Not recorded"}
              {group.lastServiceDate
                ? ` · ${formatMaintenanceDate(group.lastServiceDate, preferences.dateFormat)}`
                : ""}
            </b>
          </div>
          <div>
            <span>Next due date</span>
            <b>
              {formatMaintenanceDate(group.nextDueDate, preferences.dateFormat)}
            </b>
          </div>
          <div>
            <span>Maintenance status</span>
            <StatusBadge status={status} />
          </div>
          <div className="detail-notes">
            <span>Notes</span>
            <p>{group.notes || "No notes added."}</p>
          </div>
        </div>
        <div className="reminder-details-whatsapp">
          <WhatsAppAction
            client={client}
            site={site}
            group={group}
            messageTemplate={preferences.whatsappMessageTemplate}
            dateFormat={preferences.dateFormat}
            countryCode={preferences.defaultCountryCode}
          />
          <small>
            WhatsApp opens a draft. Review it and press Send in WhatsApp to
            contact the client.
          </small>
        </div>
        <div className="modal-footer">
          <span className="footer-spacer" />
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}

function currentDateLabel(today, dateFormat) {
  return today ? formatMaintenanceDate(today, dateFormat) : "—";
}

export default function RemindersPage() {
  const { clients, sites, extinguisherGroups, preferences } = useClients();
  const [activeNav, setActiveNav] = useState("Reminders");
  const [category, setCategory] = useState("All Reminders");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("nearest");
  const [detailReminder, setDetailReminder] = useState(null);
  const today = useSyncExternalStore(
    subscribeToMuscatDate,
    getMuscatToday,
    getServerDateSnapshot,
  );

  const eligibleReminders = useMemo(() => {
    const seen = new Set();
    return extinguisherGroups.flatMap((group) => {
      if (group.archived || seen.has(group.id)) return [];
      seen.add(group.id);
      const client = clients.find((item) => item.id === group.clientId);
      const site = sites.find((item) => item.id === group.siteId);
      if (
        !client ||
        !site ||
        client.status !== "Active" ||
        site.status !== "Active" ||
        site.clientId !== client.id
      )
        return [];
      return [
        {
          group,
          client,
          site,
          status: getMaintenanceStatus(
            group.nextDueDate,
            today,
            preferences.upcomingMaintenanceWindowDays,
          ),
          daysUntilDue: getDaysUntilDue(group.nextDueDate, today),
        },
      ];
    });
  }, [
    extinguisherGroups,
    clients,
    sites,
    today,
    preferences.upcomingMaintenanceWindowDays,
  ]);

  const summary = useMemo(
    () =>
      getReminderCounts(
        eligibleReminders,
        preferences.upcomingMaintenanceWindowDays,
      ),
    [eligibleReminders, preferences.upcomingMaintenanceWindowDays],
  );
  const windowCategory = `Due in ${preferences.upcomingMaintenanceWindowDays} Days`;
  const reminderCategories = [
    ...new Set([
      "All Reminders",
      "Overdue",
      "Due Today",
      "Due in 7 Days",
      windowCategory,
    ]),
  ];

  const visibleReminders = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = eligibleReminders.filter((item) => {
      const categoryMatch = matchesReminderCategory(
        category,
        item.daysUntilDue,
        preferences.upcomingMaintenanceWindowDays,
      );
      const statusMatch =
        statusFilter === "All statuses" || item.status === statusFilter;
      const typeMatch =
        typeFilter === "All types" ||
        item.group.extinguisherType === typeFilter;
      const searchMatch =
        !query ||
        [item.client.name, item.client.company || "", item.site.name].some(
          (value) => value.toLowerCase().includes(query),
        );
      return categoryMatch && statusMatch && typeMatch && searchMatch;
    });
    return filtered.sort((a, b) => {
      const left =
        a.daysUntilDue === null ? Number.POSITIVE_INFINITY : a.daysUntilDue;
      const right =
        b.daysUntilDue === null ? Number.POSITIVE_INFINITY : b.daysUntilDue;
      if (!Number.isFinite(left)) return Number.isFinite(right) ? 1 : 0;
      if (!Number.isFinite(right)) return -1;
      return sortOrder === "nearest" ? left - right : right - left;
    });
  }, [
    eligibleReminders,
    category,
    statusFilter,
    typeFilter,
    search,
    sortOrder,
    preferences.upcomingMaintenanceWindowDays,
  ]);

  const groupedReminders = useMemo(() => {
    const groups = new Map();
    visibleReminders.forEach((reminder) => {
      const key = reminder.client.id;
      if (!groups.has(key))
        groups.set(key, { client: reminder.client, reminders: [] });
      groups.get(key).reminders.push(reminder);
    });
    return Array.from(groups.values());
  }, [visibleReminders]);

  const categoryCounts = {
    "All Reminders": eligibleReminders.length,
    Overdue: summary.overdue,
    "Due Today": summary.today,
    "Due in 7 Days": summary.within7,
    [windowCategory]: summary.withinWindow,
  };

  return (
    <DashboardFrame activeNav={activeNav} setActiveNav={setActiveNav}>
      <section className="reminders-page">
        <div className="reminders-page-heading">
          <div>
            <span className="eyebrow">
              MAINTENANCE FOLLOW-UP <i />
            </span>
            <h1>Reminders</h1>
            <p>Track upcoming and overdue maintenance and contact clients.</p>
          </div>
          <span className="reminder-current-date">
            <Icon name="calendar" size={16} />
            {currentDateLabel(today, preferences.dateFormat)}
          </span>
        </div>
        <div className="reminders-manual-note">
          <Icon name="whatsapp" size={16} />
          <span>
            WhatsApp opens a pre-filled draft. Review the details and press Send
            manually in WhatsApp.
          </span>
        </div>

        <section
          className="reminder-summary-grid"
          aria-label="Reminder summary"
        >
          <SummaryCard
            label="Overdue Groups"
            value={summary.overdue}
            tone="red"
            icon="alert"
          />
          <SummaryCard
            label="Due Today"
            value={summary.today}
            tone="orange"
            icon="calendar"
          />
          <SummaryCard
            label="Due Within 7 Days"
            value={summary.within7}
            tone="blue"
            icon="clock"
          />
          <SummaryCard
            label={`Due Within ${preferences.upcomingMaintenanceWindowDays} Days`}
            value={summary.withinWindow}
            tone="green"
            icon="calendar"
          />
        </section>

        <section
          className="reminder-list-section"
          aria-label="Maintenance reminders"
        >
          <div className="reminder-list-heading">
            <div>
              <h2>
                Maintenance reminders <span>{visibleReminders.length}</span>
              </h2>
              <p>Active extinguisher groups, sorted by due date</p>
            </div>
            <label className="client-search">
              <span className="search-symbol" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search by client or building"
                placeholder="Search client or building..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>
          <div
            className="reminder-category-tabs"
            role="group"
            aria-label="Reminder category"
          >
            {reminderCategories.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                className={category === item ? "selected" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
                <span>{categoryCounts[item]}</span>
              </button>
            ))}
          </div>
          <div className="reminder-filter-row">
            <label>
              <span>Extinguisher type</span>
              <select
                aria-label="Filter by extinguisher type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option>All types</option>
                {extinguisherTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Maintenance status</span>
              <select
                aria-label="Filter by maintenance status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option>All statuses</option>
                {maintenanceStatuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="reminder-sort">
              <span>Sort</span>
              <select
                aria-label="Sort by due date"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              >
                <option value="nearest">Nearest due date</option>
                <option value="furthest">Furthest due date</option>
              </select>
            </label>
          </div>

          <div className="reminders-table-wrap">
            <table className="reminders-table">
              <thead>
                <tr>
                  <th>SITE / BUILDING</th>
                  <th>EXTINGUISHER</th>
                  <th>QTY</th>
                  <th>LOCATION / FLOOR</th>
                  <th>NEXT DUE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {groupedReminders.map(({ client, reminders }) => (
                  <Fragment key={client.id}>
                    <ClientGroupHeader
                      client={client}
                      reminders={reminders}
                      countryCode={preferences.defaultCountryCode}
                    />
                    {reminders.map((reminder) => (
                      <ReminderRow
                        key={reminder.group.id}
                        reminder={reminder}
                        onView={setDetailReminder}
                        preferences={preferences}
                      />
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <div className="reminders-mobile-list">
            {groupedReminders.map(({ client, reminders }) => (
              <section className="reminder-mobile-client-group" key={client.id}>
                <ClientGroupContent
                  client={client}
                  reminders={reminders}
                  countryCode={preferences.defaultCountryCode}
                />
                {reminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.group.id}
                    reminder={reminder}
                    onView={setDetailReminder}
                    preferences={preferences}
                  />
                ))}
              </section>
            ))}
          </div>
          {visibleReminders.length === 0 && (
            <div className="clients-empty">
              <span className="empty-icon">
                <Icon name="bell" size={21} />
              </span>
              <b>No reminders found</b>
              <p>Try another category, search, or filter.</p>
              <button
                type="button"
                onClick={() => {
                  setCategory("All Reminders");
                  setTypeFilter("All types");
                  setStatusFilter("All statuses");
                  setSearch("");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
        <footer className="page-footer">
          <span>
            FlameTrack <b>·</b> Fire safety, kept simple
          </span>
          <span>
            Muscat, Oman <i /> GST
          </span>
        </footer>
      </section>
      {detailReminder && (
        <ReminderDetails
          reminder={detailReminder}
          onClose={() => setDetailReminder(null)}
          preferences={preferences}
        />
      )}
    </DashboardFrame>
  );
}

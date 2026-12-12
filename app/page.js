"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import DashboardFrame, { Icon } from "./components/dashboard-frame";
import { useClients } from "./components/client-data-provider";
import {
  formatMaintenanceDate,
  getDaysUntilDue,
  getMaintenanceStatus,
  getMuscatToday,
  getServerDateSnapshot,
  getReminderCounts,
  subscribeToMuscatDate,
} from "./lib/maintenance";
import { createReminderMessage, createWhatsAppLink } from "./lib/whatsapp";

function StatCard({ item }) {
  return (
    <article className="stat-card card">
      <div className="stat-icon-wrap">
        <span className={`stat-icon ${item.tone}`}>
          <Icon name={item.icon} size={19} />
        </span>
      </div>
      <p>{item.label}</p>
      <div className="stat-value">{item.value}</div>
      <div className="stat-detail">{item.detail}</div>
    </article>
  );
}

function StatusCard({ item }) {
  return (
    <article className={`status-card ${item.tone}`}>
      <div className="status-card-top">
        <span className="status-dot" />
        <span>{item.label}</span>
        <Icon name={item.tone === "red" ? "alert" : "calendar"} size={16} />
      </div>
      <strong>{item.count}</strong>
      <small className="text-center w-full">{item.note}</small>
    </article>
  );
}

function StatusBadge({ status }) {
  const tone =
    status === "Overdue" ? "red" : status === "Due Today" ? "orange" : "blue";
  return (
    <span className={`badge status-badge ${tone}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}

function MaintenanceActions({ item, preferences }) {
  const { group, client, site } = item;
  const message = createReminderMessage(
    client,
    site,
    group,
    preferences.whatsappMessageTemplate,
    preferences.dateFormat,
  );
  const whatsappUrl = createWhatsAppLink(
    client.phone,
    message,
    preferences.defaultCountryCode,
  );
  const mapsUrl =
    site.mapLink ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address || `${site.name}, Oman`)}`;

  return (
    <div className="row-actions">
      <Link
        className="details-button"
        href="/extinguisher-groups"
        aria-label={`View extinguisher groups for ${client.name}`}
      >
        Groups
      </Link>
      {whatsappUrl ? (
        <a
          className="action-square whatsapp"
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Prepare WhatsApp reminder for ${client.name}`}
          title="Prepare WhatsApp reminder"
        >
          <Icon name="whatsapp" size={16} />
        </a>
      ) : (
        <span
          className="action-square whatsapp"
          aria-label={`WhatsApp unavailable for ${client.name}`}
          title="Add a valid client phone number to use WhatsApp"
        >
          <Icon name="whatsapp" size={16} />
        </span>
      )}
      <a
        className="action-square maps"
        href={mapsUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${site.name} in Google Maps`}
        title="Open in Maps"
      >
        <Icon name="map" size={16} />
      </a>
    </div>
  );
}

function UrgentMaintenance({ items, preferences }) {
  const displayedItems = items.slice(0, 6);
  return (
    <section className="urgent-section" id="urgent-maintenance">
      <div className="section-heading">
        <div>
          <div className="section-title">
            <h2>Urgent maintenance</h2>
            <span className="total-badge">
              {items.length} {items.length === 1 ? "group" : "groups"}
            </span>
          </div>
          <p>Service groups that need your attention</p>
        </div>
        <Link className="btn btn-ghost see-reminders" href="/reminders">
          All reminders <span>→</span>
        </Link>
      </div>
      <div className="desktop-table-wrap">
        <table className="maintenance-table">
          <thead>
            <tr>
              <th>CLIENT / BUILDING</th>
              <th>EXTINGUISHER GROUP</th>
              <th>QUANTITY</th>
              <th>DUE DATE</th>
              <th>STATUS</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {displayedItems.map(({ group, client, site, status }) => (
              <tr key={group.id}>
                <td>
                  <span className="client-cell">
                    <b>{client.company || client.name}</b>
                    <small>{site.name}</small>
                  </span>
                </td>
                <td>
                  <span className="type-cell">
                    <span className="type-symbol">
                      <Icon name="extinguisher" size={16} />
                    </span>
                    <span>
                      {group.extinguisherType}
                      <small>{group.capacity}</small>
                    </span>
                  </span>
                </td>
                <td>{group.quantity} units</td>
                <td className="due-date">
                  <Icon name="calendar" size={14} />
                  {formatMaintenanceDate(
                    group.nextDueDate,
                    preferences.dateFormat,
                  )}
                </td>
                <td>
                  <StatusBadge status={status} />
                </td>
                <td>
                  <MaintenanceActions
                    item={{ group, client, site }}
                    preferences={preferences}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="dashboard-empty-note">No active groups are due soon.</p>
        )}
        {items.length > displayedItems.length && (
          <p className="dashboard-list-note">
            Showing the 6 nearest due groups.
          </p>
        )}
      </div>
      <div className="mobile-maintenance-list">
        {displayedItems.map(({ group, client, site, status }) => (
          <article className="maintenance-card card" key={group.id}>
            <div className="mobile-card-top">
              <StatusBadge status={status} />
            </div>
            <div className="mobile-client">
              <b>{client.company || client.name}</b>
              <span>{site.name}</span>
            </div>
            <div className="mobile-group">
              <span className="type-symbol">
                <Icon name="extinguisher" size={17} />
              </span>
              <span>
                <b>
                  {group.extinguisherType} · {group.capacity}
                </b>
                <small>{group.quantity} extinguishers</small>
              </span>
            </div>
            <div className="mobile-due">
              <span>Due date</span>
              <b>
                <Icon name="calendar" size={14} />
                {formatMaintenanceDate(
                  group.nextDueDate,
                  preferences.dateFormat,
                )}
              </b>
            </div>
            <MaintenanceActions
              item={{ group, client, site }}
              preferences={preferences}
            />
          </article>
        ))}
        {items.length === 0 && (
          <p className="dashboard-empty-note">No active groups are due soon.</p>
        )}
      </div>
    </section>
  );
}

function QuickActions() {
  const actions = [
    {
      title: "Add client",
      note: "Start with a client",
      icon: "users",
      tone: "blue",
      href: "/clients",
    },
    {
      title: "Add building",
      note: "Add a client site",
      icon: "building",
      tone: "violet",
      href: "/sites",
    },
    {
      title: "Add extinguisher group",
      note: "Track by group & quantity",
      icon: "extinguisher",
      tone: "green",
      href: "/extinguisher-groups",
    },
    {
      title: "View reminders",
      note: "Review due dates",
      icon: "bell",
      tone: "orange",
      href: "/reminders",
    },
  ];
  return (
    <section className="quick-section">
      <div className="section-heading compact-heading">
        <div>
          <h2>Quick actions</h2>
          <p>Common tasks, all in one place</p>
        </div>
      </div>
      <div className="quick-grid">
        {actions.map((action) => (
          <Link
            className="quick-action card"
            href={action.href}
            key={action.title}
          >
            <span className={`quick-icon ${action.tone}`}>
              <Icon name={action.icon} size={18} />
            </span>
            <span className="quick-copy">
              <b>{action.title}</b>
              <small>{action.note}</small>
            </span>
            <Icon name="plus" size={17} className="quick-plus" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { clients, sites, extinguisherGroups, preferences } = useClients();
  const today = useSyncExternalStore(
    subscribeToMuscatDate,
    getMuscatToday,
    getServerDateSnapshot,
  );

  const activeMaintenanceGroups = useMemo(() => {
    const clientsById = new Map(clients.map((client) => [client.id, client]));
    const sitesById = new Map(sites.map((site) => [site.id, site]));
    const seen = new Set();
    return extinguisherGroups.flatMap((group) => {
      if (group.archived || seen.has(group.id)) return [];
      seen.add(group.id);
      const client = clientsById.get(group.clientId);
      const site = sitesById.get(group.siteId);
      if (
        !client ||
        !site ||
        client.status !== "Active" ||
        site.status !== "Active" ||
        site.clientId !== client.id
      )
        return [];
      const status = getMaintenanceStatus(
        group.nextDueDate,
        today,
        preferences.upcomingMaintenanceWindowDays,
      );
      return [
        {
          group,
          client,
          site,
          status,
          daysUntilDue: getDaysUntilDue(group.nextDueDate, today),
        },
      ];
    });
  }, [
    clients,
    sites,
    extinguisherGroups,
    today,
    preferences.upcomingMaintenanceWindowDays,
  ]);

  const summary = useMemo(
    () =>
      getReminderCounts(
        activeMaintenanceGroups,
        preferences.upcomingMaintenanceWindowDays,
      ),
    [activeMaintenanceGroups, preferences.upcomingMaintenanceWindowDays],
  );
  const urgentItems = useMemo(
    () =>
      activeMaintenanceGroups
        .filter((item) =>
          ["Overdue", "Due Today", "Upcoming"].includes(item.status),
        )
        .sort((a, b) => a.daysUntilDue - b.daysUntilDue),
    [activeMaintenanceGroups],
  );

  const dashboardStats = [
    {
      label: "Total Clients",
      value: clients.length,
      detail: `${clients.filter((client) => client.status === "Archived").length} archived`,
      icon: "users",
      tone: "blue",
    },
    {
      label: "Total Buildings",
      value: sites.length,
      detail: `${sites.filter((site) => site.status === "Archived").length} archived`,
      icon: "building",
      tone: "violet",
    },
    {
      label: "Total Extinguishers",
      value: extinguisherGroups.reduce(
        (total, group) => total + group.quantity,
        0,
      ),
      detail: `Across ${extinguisherGroups.length} groups`,
      icon: "extinguisher",
      tone: "green",
    },
  ];
  const maintenanceSummary = [
    {
      label: "Overdue",
      count: summary.overdue,
      note: "Past due date",
      tone: "red",
    },
    {
      label: "Due today",
      count: summary.today,
      note: "Schedule service today",
      tone: "orange",
    },
    {
      label: "Upcoming",
      count: activeMaintenanceGroups.filter(
        (item) => item.status === "Upcoming",
      ).length,
      note: `Within the next ${preferences.upcomingMaintenanceWindowDays} days`,
      tone: "blue",
    },
  ];

  return (
    <DashboardFrame activeNav="Dashboard" setActiveNav={() => {}}>
      <section className="welcome-section">
        <div>
          <span className="eyebrow">
            YOUR SERVICE OVERVIEW <i />
          </span>
          <h1>Good morning!</h1>
          <p>Here&apos;s your fire safety maintenance overview.</p>
        </div>
        <Link href="/clients" className="btn btn-primary add-client">
          <Icon name="plus" size={17} />
          Add Client
        </Link>
      </section>
      <section className="stats-grid" aria-label="Key totals">
        {dashboardStats.map((item) => (
          <StatCard key={item.label} item={item} />
        ))}
      </section>
      <section className="overview-section">
        <div className="section-heading overview-heading">
          <div>
            <h2>Maintenance overview</h2>
            <p>Keep every extinguisher group on schedule.</p>
          </div>
          <span className="period-label">
            <Icon name="clock" size={14} /> Next{" "}
            {preferences.upcomingMaintenanceWindowDays} days
          </span>
        </div>
        <div className="status-grid">
          {maintenanceSummary.map((item) => (
            <StatusCard key={item.label} item={item} />
          ))}
        </div>
      </section>
      <UrgentMaintenance items={urgentItems} preferences={preferences} />
      <QuickActions />
      <footer className="page-footer">
        <span>
          FlameTrack <b>·</b> Fire safety, kept simple
        </span>
        <span>
          Muscat, Oman <i /> GST
        </span>
      </footer>
    </DashboardFrame>
  );
}

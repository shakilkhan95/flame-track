"use client";

import { useState } from "react";
import { dashboardStats, maintenanceSummary, urgentGroups } from "./data/dashboard";
import DashboardFrame, { Icon } from "./components/dashboard-frame";
import { useClients } from "./components/client-data-provider";
import { formatMaintenanceDate } from "./lib/maintenance";

function StatCard({ item }) {
  return <article className="stat-card card"><div className="stat-icon-wrap"><span className={`stat-icon ${item.tone}`}><Icon name={item.icon} size={19}/></span><span className="stat-trend"><Icon name="arrow" size={12}/></span></div><p>{item.label}</p><div className="stat-value">{item.value}</div><div className="stat-detail">{item.detail}</div></article>;
}

function StatusCard({ item }) {
  return <article className={`status-card ${item.tone}`}><div className="status-card-top"><span className="status-dot"/><span>{item.label}</span><Icon name={item.tone === "red" ? "alert" : "calendar"} size={16}/></div><strong>{item.count}</strong><small>{item.note}</small></article>;
}

function formatDate(date, dateFormat) {
  return formatMaintenanceDate(date, dateFormat);
}

function whatsappLink(group, dateFormat) {
  const message = `Hello ${group.client}, a reminder that ${group.quantity} ${group.capacity} ${group.extinguisher} extinguishers at ${group.building} are due for ${group.status.toLowerCase()} service on ${formatDate(group.dueDate, dateFormat)}. Please let me know a suitable time.`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function UrgentMaintenance({ dateFormat }) {
  return <section className="urgent-section" id="urgent-maintenance">
    <div className="section-heading"><div><div className="section-title"><h2>Urgent maintenance</h2><span className="total-badge">3 groups</span></div><p>Service groups that need your attention</p></div><button className="btn btn-ghost see-reminders" type="button">All reminders <span>→</span></button></div>
    <div className="desktop-table-wrap">
      <table className="maintenance-table"><thead><tr><th>CLIENT / BUILDING</th><th>EXTINGUISHER GROUP</th><th>QUANTITY</th><th>DUE DATE</th><th>STATUS</th><th aria-label="Actions"/></tr></thead>
        <tbody>{urgentGroups.map(group => <tr key={`${group.client}-${group.extinguisher}`}>
          <td><span className="client-cell"><b>{group.client}</b><small>{group.building}</small></span></td>
          <td><span className="type-cell"><span className="type-symbol"><Icon name="extinguisher" size={16}/></span><span>{group.extinguisher}<small>{group.capacity}</small></span></span></td>
          <td>{group.quantity} units</td><td className="due-date"><Icon name="calendar" size={14}/>{formatDate(group.dueDate, dateFormat)}</td>
          <td><StatusBadge status={group.status}/></td>
          <td><RowActions group={group} dateFormat={dateFormat}/></td>
        </tr>)}</tbody></table>
    </div>
    <div className="mobile-maintenance-list">{urgentGroups.map(group => <MaintenanceCard key={`${group.client}-${group.extinguisher}`} group={group} dateFormat={dateFormat}/>)}</div>
  </section>;
}

function StatusBadge({ status }) {
  const tone = status === "Overdue" ? "red" : status === "Due Today" ? "orange" : "blue";
  return <span className={`badge status-badge ${tone}`}><span className="status-dot"/>{status}</span>;
}

function RowActions({ group, dateFormat }) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${group.building}, Oman`)}`;
  return <div className="row-actions"><button className="details-button" type="button" aria-label={`View details for ${group.client}`}>Details</button><a className="action-square whatsapp" href={whatsappLink(group, dateFormat)} target="_blank" rel="noreferrer" aria-label={`Prepare WhatsApp reminder for ${group.client}`} title="Prepare WhatsApp reminder"><Icon name="whatsapp" size={16}/></a><a className="action-square maps" href={mapsUrl} target="_blank" rel="noreferrer" aria-label={`Open ${group.building} in Google Maps`} title="Open in Maps"><Icon name="map" size={16}/></a></div>;
}

function MaintenanceCard({ group, dateFormat }) {
  return <article className="maintenance-card card"><div className="mobile-card-top"><StatusBadge status={group.status}/><button className="mobile-more" aria-label={`More actions for ${group.client}`}><Icon name="more"/></button></div>
    <div className="mobile-client"><b>{group.client}</b><span>{group.building}</span></div>
    <div className="mobile-group"><span className="type-symbol"><Icon name="extinguisher" size={17}/></span><span><b>{group.extinguisher} · {group.capacity}</b><small>{group.quantity} extinguishers</small></span></div>
    <div className="mobile-due"><span>Due date</span><b><Icon name="calendar" size={14}/>{formatDate(group.dueDate, dateFormat)}</b></div>
    <RowActions group={group} dateFormat={dateFormat}/>
  </article>;
}

function QuickActions({ setActiveNav }) {
  const actions = [
    { title: "Add client", note: "Start with a client", icon: "users", tone: "blue" },
    { title: "Add building", note: "Add a client site", icon: "building", tone: "violet" },
    { title: "Add extinguisher group", note: "Track by group & quantity", icon: "extinguisher", tone: "green" },
    { title: "View reminders", note: "Review due dates", icon: "bell", tone: "orange", onClick: () => setActiveNav("Reminders") },
  ];
  return <section className="quick-section"><div className="section-heading compact-heading"><div><h2>Quick actions</h2><p>Common tasks, all in one place</p></div></div><div className="quick-grid">{actions.map(action => <button className="quick-action card" type="button" key={action.title} onClick={action.onClick}><span className={`quick-icon ${action.tone}`}><Icon name={action.icon} size={18}/></span><span className="quick-copy"><b>{action.title}</b><small>{action.note}</small></span><Icon name="plus" size={17} className="quick-plus"/></button>)}</div></section>;
}

export default function Home() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const { preferences } = useClients();
  return <DashboardFrame activeNav={activeNav} setActiveNav={setActiveNav}>
        <section className="welcome-section"><div><span className="eyebrow">YOUR SERVICE OVERVIEW <i/></span><h1>Good morning!</h1><p>Here&apos;s your fire safety maintenance overview.</p></div><button className="btn btn-primary add-client"><Icon name="plus" size={17}/>Add Client</button></section>
        <section className="stats-grid" aria-label="Key totals">{dashboardStats.map(item => <StatCard key={item.label} item={item}/>)}</section>
        <section className="overview-section"><div className="section-heading overview-heading"><div><h2>Maintenance overview</h2><p>Keep every extinguisher group on schedule.</p></div><span className="period-label"><Icon name="clock" size={14}/> Next 30 days</span></div><div className="status-grid">{maintenanceSummary.map(item => <StatusCard key={item.label} item={item}/>)}</div></section>
        <UrgentMaintenance dateFormat={preferences.dateFormat}/>
        <QuickActions setActiveNav={setActiveNav}/>
        <footer className="page-footer"><span>FlameTrack <b>·</b> Fire safety, kept simple</span><span>Muscat, Oman <i/> GST</span></footer>
  </DashboardFrame>;
}

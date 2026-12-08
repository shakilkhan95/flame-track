"use client";

import { useState } from "react";
import { dashboardStats, maintenanceSummary, navigation, urgentGroups } from "./data/dashboard";

const iconPaths = {
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/></>,
  extinguisher: <><path d="M9 4h6v3H9zM12 7v2M15 5h3l2 2M18 7v4M10 9h5v12h-5zM8 11H6v5h2"/><path d="M12 12v4"/></>,
  alert: <><path d="m10.3 3.9-8 14a2 2 0 0 0 1.7 3h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 1 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 1 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 1 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  whatsapp: <><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.7a8.5 8.5 0 1 1 16.3-3.8Z"/><path d="M8.8 8.5c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4-.1.6.5.9 1.2 1.6 2.1 2.1.2.1.4.1.6-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.3.3.5 0 .3-.2 1.1-.7 1.5-.5.5-1.1.6-1.5.5-1-.2-2.3-.8-3.6-2-1.2-1.1-2-2.5-2.2-3.4-.2-.7 0-1.7.5-2.5Z"/></>,
  map: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  arrow: <><path d="M7 17 17 7M7 7h10v10"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
};

function Icon({ name, size = 18, className = "" }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

function Logo() {
  return <a className="brand" href="#dashboard" aria-label="FlameTrack dashboard"><span className="brand-symbol"><Icon name="extinguisher" size={20}/></span><span>Flame<span>Track</span></span></a>;
}

function Sidebar({ activeNav, setActiveNav }) {
  return <aside className="sidebar">
    <Logo/>
    <div className="nav-caption">WORKSPACE</div>
    <nav className="side-nav" aria-label="Main navigation">
      {navigation.map(item => <button key={item.label} onClick={() => setActiveNav(item.label)} className={`nav-link ${activeNav === item.label ? "active" : ""}`} aria-current={activeNav === item.label ? "page" : undefined}>
        <Icon name={item.icon}/><span className="nav-label">{item.label}</span>{item.count && <span className="nav-count">{item.count}</span>}
      </button>)}
    </nav>
    <div className="sidebar-bottom"><div className="sidebar-location"><span className="location-mark"><Icon name="map" size={14}/></span><span>Muscat, Oman<small>Local time · GST</small></span></div>
      <button className="account-button"><span className="avatar">JD</span><span className="account-copy"><b>Jordan Davis</b><small>Fire safety technician</small></span><Icon name="more" size={17}/></button>
    </div>
  </aside>;
}

function StatCard({ item }) {
  return <article className="stat-card card"><div className="stat-icon-wrap"><span className={`stat-icon ${item.tone}`}><Icon name={item.icon} size={19}/></span><span className="stat-trend"><Icon name="arrow" size={12}/></span></div><p>{item.label}</p><div className="stat-value">{item.value}</div><div className="stat-detail">{item.detail}</div></article>;
}

function StatusCard({ item }) {
  return <article className={`status-card ${item.tone}`}><div className="status-card-top"><span className="status-dot"/><span>{item.label}</span><Icon name={item.tone === "red" ? "alert" : "calendar"} size={16}/></div><strong>{item.count}</strong><small>{item.note}</small></article>;
}

function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function whatsappLink(group) {
  const message = `Hello ${group.client}, a reminder that ${group.quantity} ${group.capacity} ${group.extinguisher} extinguishers at ${group.building} are due for ${group.status.toLowerCase()} service on ${formatDate(group.dueDate)}. Please let me know a suitable time.`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function UrgentMaintenance() {
  return <section className="urgent-section" id="urgent-maintenance">
    <div className="section-heading"><div><div className="section-title"><h2>Urgent maintenance</h2><span className="total-badge">3 groups</span></div><p>Service groups that need your attention</p></div><button className="btn btn-ghost see-reminders" type="button">All reminders <span>→</span></button></div>
    <div className="desktop-table-wrap">
      <table className="maintenance-table"><thead><tr><th>CLIENT / BUILDING</th><th>EXTINGUISHER GROUP</th><th>QUANTITY</th><th>DUE DATE</th><th>STATUS</th><th aria-label="Actions"/></tr></thead>
        <tbody>{urgentGroups.map(group => <tr key={`${group.client}-${group.extinguisher}`}>
          <td><span className="client-cell"><b>{group.client}</b><small>{group.building}</small></span></td>
          <td><span className="type-cell"><span className="type-symbol"><Icon name="extinguisher" size={16}/></span><span>{group.extinguisher}<small>{group.capacity}</small></span></span></td>
          <td>{group.quantity} units</td><td className="due-date"><Icon name="calendar" size={14}/>{formatDate(group.dueDate)}</td>
          <td><StatusBadge status={group.status}/></td>
          <td><RowActions group={group}/></td>
        </tr>)}</tbody></table>
    </div>
    <div className="mobile-maintenance-list">{urgentGroups.map(group => <MaintenanceCard key={`${group.client}-${group.extinguisher}`} group={group}/>)}</div>
  </section>;
}

function StatusBadge({ status }) {
  const tone = status === "Overdue" ? "red" : status === "Due Today" ? "orange" : "blue";
  return <span className={`badge status-badge ${tone}`}><span className="status-dot"/>{status}</span>;
}

function RowActions({ group }) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${group.building}, Oman`)}`;
  return <div className="row-actions"><button className="details-button" type="button" aria-label={`View details for ${group.client}`}>Details</button><a className="action-square whatsapp" href={whatsappLink(group)} target="_blank" rel="noreferrer" aria-label={`Prepare WhatsApp reminder for ${group.client}`} title="Prepare WhatsApp reminder"><Icon name="whatsapp" size={16}/></a><a className="action-square maps" href={mapsUrl} target="_blank" rel="noreferrer" aria-label={`Open ${group.building} in Google Maps`} title="Open in Maps"><Icon name="map" size={16}/></a></div>;
}

function MaintenanceCard({ group }) {
  return <article className="maintenance-card card"><div className="mobile-card-top"><StatusBadge status={group.status}/><button className="mobile-more" aria-label={`More actions for ${group.client}`}><Icon name="more"/></button></div>
    <div className="mobile-client"><b>{group.client}</b><span>{group.building}</span></div>
    <div className="mobile-group"><span className="type-symbol"><Icon name="extinguisher" size={17}/></span><span><b>{group.extinguisher} · {group.capacity}</b><small>{group.quantity} extinguishers</small></span></div>
    <div className="mobile-due"><span>Due date</span><b><Icon name="calendar" size={14}/>{formatDate(group.dueDate)}</b></div>
    <RowActions group={group}/>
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
  return <main className="dashboard-shell" id="dashboard">
    <Sidebar activeNav={activeNav} setActiveNav={setActiveNav}/>
    <div className="main-area">
      <header className="topbar"><div className="topbar-context"><span className="mobile-brand"><Logo/></span><span>Workspace</span><span className="crumb-slash">/</span><b>{activeNav}</b></div><div className="topbar-right"><span className="current-date"><Icon name="calendar" size={15}/> Tuesday, 8 December 2026</span><button className="top-icon" aria-label="Notifications"><Icon name="bell" size={18}/><i/></button><span className="header-avatar">JD</span></div></header>
      <div className="content-wrap">
        <section className="welcome-section"><div><span className="eyebrow">YOUR SERVICE OVERVIEW <i/></span><h1>Good morning!</h1><p>Here&apos;s your fire safety maintenance overview.</p></div><button className="btn btn-primary add-client"><Icon name="plus" size={17}/>Add Client</button></section>
        <section className="stats-grid" aria-label="Key totals">{dashboardStats.map(item => <StatCard key={item.label} item={item}/>)}</section>
        <section className="overview-section"><div className="section-heading overview-heading"><div><h2>Maintenance overview</h2><p>Keep every extinguisher group on schedule.</p></div><span className="period-label"><Icon name="clock" size={14}/> Next 30 days</span></div><div className="status-grid">{maintenanceSummary.map(item => <StatusCard key={item.label} item={item}/>)}</div></section>
        <UrgentMaintenance/>
        <QuickActions setActiveNav={setActiveNav}/>
        <footer className="page-footer"><span>FlameTrack <b>·</b> Fire safety, kept simple</span><span>Muscat, Oman <i/> GST</span></footer>
      </div>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.map(item => <button key={item.label} className={`mobile-nav-item ${activeNav === item.label ? "active" : ""}`} onClick={() => setActiveNav(item.label)} aria-current={activeNav === item.label ? "page" : undefined}><Icon name={item.icon} size={18}/><span>{item.label === "Sites / Buildings" ? "Sites" : item.label === "Extinguishers" ? "Groups" : item.label}</span></button>)}</nav>
  </main>;
}

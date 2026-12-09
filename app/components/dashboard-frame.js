"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { navigation } from "../data/dashboard";
import { useClients } from "./client-data-provider";
import { formatMaintenanceDate, getMuscatToday, getServerDateSnapshot, subscribeToMuscatDate } from "../lib/maintenance";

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
  archive: <><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/></>,
  phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 8.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z"/></>,
  link: <><path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/></>,
};

export function Icon({ name, size = 18, className = "" }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

function Logo() {
  return <Link className="brand" href="/" aria-label="FlameTrack dashboard"><span className="brand-symbol"><Icon name="extinguisher" size={20}/></span><span>Flame<span>Track</span></span></Link>;
}

function NavItem({ item, activeNav, setActiveNav, mobile = false }) {
  const className = `${mobile ? "mobile-nav-item" : "nav-link"} ${activeNav === item.label ? "active" : ""}`;
  const label = mobile ? item.label === "Sites / Buildings" ? "Sites" : item.label === "Extinguishers" ? "Groups" : item.label : item.label;
  const content = <><Icon name={item.icon} size={mobile ? 18 : 18}/><span className={mobile ? "" : "nav-label"}>{label}</span>{!mobile && item.count && <span className="nav-count">{item.count}</span>}</>;
  const aria = { className, "aria-current": activeNav === item.label ? "page" : undefined };
  const route = item.label === "Dashboard" ? "/" : item.label === "Clients" ? "/clients" : item.label === "Sites / Buildings" ? "/sites" : item.label === "Extinguishers" ? "/extinguisher-groups" : item.label === "Reminders" ? "/reminders" : item.label === "Settings" ? "/settings" : null;
  if (route) {
    return <Link {...aria} href={route} aria-label={item.label}>{content}</Link>;
  }
  return <button {...aria} type="button" onClick={() => setActiveNav(item.label)}>{content}</button>;
}

function Sidebar({ activeNav, setActiveNav, technicianProfile }) {
  const initials = technicianProfile.name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  return <aside className="sidebar">
    <Logo/>
    <div className="nav-caption">WORKSPACE</div>
    <nav className="side-nav" aria-label="Main navigation">{navigation.map(item => <NavItem key={item.label} item={item} activeNav={activeNav} setActiveNav={setActiveNav}/>)}</nav>
    <div className="sidebar-bottom"><div className="sidebar-location"><span className="location-mark"><Icon name="map" size={14}/></span><span>Muscat, Oman<small>Local time · GST</small></span></div>
      <button className="account-button" type="button"><span className="avatar">{initials || "FT"}</span><span className="account-copy"><b>{technicianProfile.name}</b><small>Fire safety technician</small></span><Icon name="more" size={17}/></button>
    </div>
  </aside>;
}

function Header({ activeNav, currentDate, dateFormat, technicianProfile }) {
  const initials = technicianProfile.name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  return <header className="topbar"><div className="topbar-context"><span className="mobile-brand"><Logo/></span><span>Workspace</span><span className="crumb-slash">/</span><b>{activeNav}</b></div><div className="topbar-right"><span className="current-date"><Icon name="calendar" size={15}/>{formatMaintenanceDate(currentDate, dateFormat)}</span><button className="top-icon" type="button" aria-label="Notifications"><Icon name="bell" size={18}/><i/></button><span className="header-avatar">{initials || "FT"}</span></div></header>;
}

function MobileNav({ activeNav, setActiveNav }) {
  return <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.map(item => <NavItem key={item.label} item={item} activeNav={activeNav} setActiveNav={setActiveNav} mobile/>)}</nav>;
}

export default function DashboardFrame({ children, activeNav, setActiveNav }) {
  const { technicianProfile, preferences } = useClients();
  const currentDate = useSyncExternalStore(subscribeToMuscatDate, getMuscatToday, getServerDateSnapshot);
  return <main className="dashboard-shell">
    <Sidebar activeNav={activeNav} setActiveNav={setActiveNav} technicianProfile={technicianProfile}/>
    <div className="main-area"><Header activeNav={activeNav} currentDate={currentDate} dateFormat={preferences.dateFormat} technicianProfile={technicianProfile}/><div className="content-wrap">{children}</div></div>
    <MobileNav activeNav={activeNav} setActiveNav={setActiveNav}/>
  </main>;
}

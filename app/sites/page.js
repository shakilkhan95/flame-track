"use client";

import { useMemo, useState } from "react";
import DashboardFrame, { Icon } from "../components/dashboard-frame";
import { useClients } from "../components/client-data-provider";

function BuildingStatus({ status }) {
  return <span className={`client-status ${status.toLowerCase()}`}><i/>{status}</span>;
}

function BuildingSummary({ label, count, tone, selected, onClick }) {
  const icon = label === "Total Buildings" ? "building" : label === "Active Buildings" ? "check" : "archive";
  return <button type="button" className={`client-summary-card ${selected ? "selected" : ""}`} onClick={onClick}>
    <span className={`summary-icon ${tone}`}><Icon name={icon} size={18}/></span>
    <span className="summary-copy"><span>{label}</span><strong>{count}</strong></span>
    <span className="summary-arrow">→</span>
  </button>;
}

function BuildingActions({ site, onView, onEdit, onToggleArchive }) {
  return <div className="client-row-actions">
    <button type="button" onClick={() => onView(site)} aria-label={`View ${site.name}`}>View</button>
    <button type="button" onClick={() => onEdit(site)} aria-label={`Edit ${site.name}`}>Edit</button>
    {site.status === "Active"
      ? <button type="button" className="archive-action" onClick={() => onToggleArchive(site.id)} aria-label={`Archive ${site.name}`}>Archive</button>
      : <button type="button" className="restore-action" onClick={() => onToggleArchive(site.id)} aria-label={`Restore ${site.name}`}>Restore</button>}
  </div>;
}

function BuildingRow({ site, client, ...actions }) {
  return <tr>
    <td><div className="site-name-cell"><span className="site-icon"><Icon name="building" size={16}/></span><span><b>{site.name}</b><small>{site.address}</small></span></div></td>
    <td><div className="site-client-cell"><span className="site-client-initials">{client?.name.split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span><span><b>{client?.company || client?.name || "Client unavailable"}</b><small>{client?.name}</small></span></div></td>
    <td>{client?.phone ? <a className="client-contact-link" href={`tel:${client.phone.replace(/[\s()-]/g, "")}`}>{client.phone}</a> : <span className="empty-value">—</span>}</td>
    <td><span className="site-count">{site.extinguisherGroups}</span><span className="site-label">{site.extinguisherGroups === 1 ? "group" : "groups"}</span></td>
    <td><BuildingStatus status={site.status}/></td>
    <td><BuildingActions site={site} {...actions}/></td>
  </tr>;
}

function BuildingCard({ site, client, ...actions }) {
  return <article className="building-mobile-card">
    <div className="building-mobile-heading"><div className="site-name-cell"><span className="site-icon"><Icon name="building" size={16}/></span><span><b>{site.name}</b><small>{client?.company || client?.name}</small></span></div><BuildingStatus status={site.status}/></div>
    <div className="building-mobile-address"><Icon name="map" size={14}/><span>{site.address}</span></div>
    <div className="building-mobile-meta"><a href={client?.phone ? `tel:${client.phone.replace(/[\s()-]/g, "")}` : undefined}><Icon name="phone" size={14}/>{client?.phone || "No client phone"}</a><span><Icon name="extinguisher" size={15}/>{site.extinguisherGroups} extinguisher {site.extinguisherGroups === 1 ? "group" : "groups"}</span></div>
    <BuildingActions site={site} {...actions}/>
  </article>;
}

function BuildingForm({ site, clients, onClose, onSave }) {
  const [form, setForm] = useState(site
    ? { clientId: String(site.clientId), name: site.name, address: site.address, mapLink: site.mapLink, notes: site.notes }
    : { clientId: "", name: "", address: "", mapLink: "", notes: "" });
  const [error, setError] = useState("");
  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  function submit(event) {
    event.preventDefault();
    if (!form.clientId || !clients.some(client => client.id === Number(form.clientId))) return setError("Choose a client for this building.");
    if (!form.name.trim()) return setError("Enter a building or site name.");
    if (!form.address.trim()) return setError("Enter the site address.");
    const mapLink = form.mapLink.trim();
    if (mapLink) {
      try {
        const url = new URL(mapLink);
        const isGoogleMaps = ["https:", "http:"].includes(url.protocol) && (url.hostname === "maps.app.goo.gl" || url.hostname === "google.com" || url.hostname.endsWith(".google.com") || url.hostname === "goo.gl");
        if (!isGoogleMaps) return setError("Enter a valid Google Maps link.");
      } catch {
        return setError("Enter a valid Google Maps link.");
      }
    }
    onSave({ ...form, clientId: Number(form.clientId), name: form.name.trim(), address: form.address.trim(), mapLink, notes: form.notes.trim() });
  }

  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="client-modal site-modal" role="dialog" aria-modal="true" aria-labelledby="building-form-title">
      <header className="modal-header"><div><span className="modal-kicker">SITE INFORMATION</span><h2 id="building-form-title">{site ? "Edit building" : "Add building"}</h2><p>Link a service location to one of your clients.</p></div><button type="button" className="modal-close" onClick={onClose} aria-label="Close form">×</button></header>
      <form onSubmit={submit} noValidate>
        <div className="client-form-grid">
          <label className="form-field full-field"><span>Client <i>Required</i></span><select name="clientId" value={form.clientId} onChange={update}><option value="">Select a client</option>{clients.map(client => <option value={client.id} key={client.id}>{client.company ? `${client.company} · ${client.name}` : client.name}{client.status === "Archived" ? " (Archived)" : ""}</option>)}</select></label>
          <label className="form-field full-field"><span>Building / site name <i>Required</i></span><input name="name" value={form.name} onChange={update} placeholder="e.g. Main Office" autoComplete="organization" autoFocus/></label>
          <label className="form-field full-field"><span>Address <i>Required</i></span><textarea name="address" value={form.address} onChange={update} placeholder="Street, area, city, Oman" rows={2}/></label>
          <label className="form-field full-field"><span>Google Maps link <small>Optional</small></span><input name="mapLink" type="url" value={form.mapLink} onChange={update} placeholder="https://maps.google.com/..."/><small>Paste a Google Maps place or directions link.</small></label>
          <label className="form-field full-field"><span>Notes <small>Optional</small></span><textarea name="notes" value={form.notes} onChange={update} placeholder="Access details or helpful service notes" rows={2}/></label>
        </div>
        {error && <p className="form-error" role="alert"><Icon name="alert" size={15}/>{error}</p>}
        <div className="modal-footer"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">{site ? "Save changes" : "Add building"}</button></div>
      </form>
    </section>
  </div>;
}

function BuildingDetails({ site, client, onClose, onEdit, onToggleArchive }) {
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="client-modal details-modal" role="dialog" aria-modal="true" aria-labelledby="building-detail-title">
      <header className="modal-header"><div className="details-person"><span className="site-icon large-site-icon"><Icon name="building" size={20}/></span><div><span className="modal-kicker">BUILDING DETAILS</span><h2 id="building-detail-title">{site.name}</h2><p>{client?.company || client?.name}</p></div></div><button type="button" className="modal-close" onClick={onClose} aria-label="Close details">×</button></header>
      <div className="detail-grid"><div><span>Client contact</span><b>{client?.name || "Client unavailable"}</b></div><div><span>Phone</span>{client?.phone ? <a href={`tel:${client.phone.replace(/[\s()-]/g, "")}`}>{client.phone}</a> : <b>Not provided</b>}</div><div className="detail-wide"><span>Address</span><b>{site.address}</b></div><div><span>Extinguisher groups</span><b>{site.extinguisherGroups} {site.extinguisherGroups === 1 ? "group" : "groups"}</b></div><div><span>Status</span><BuildingStatus status={site.status}/></div>{site.mapLink && <div className="detail-wide"><span>Google Maps</span><a href={site.mapLink} target="_blank" rel="noreferrer">Open location <Icon name="link" size={13}/></a></div>}<div className="detail-notes"><span>Notes</span><p>{site.notes || "No notes added."}</p></div></div>
      <div className="modal-footer"><button type="button" className="secondary-button" onClick={() => onToggleArchive(site.id)}>{site.status === "Active" ? "Archive building" : "Restore building"}</button><span className="footer-spacer"/><button type="button" className="secondary-button" onClick={onClose}>Close</button><button type="button" className="primary-button" onClick={() => onEdit(site)}>Edit building</button></div>
    </section>
  </div>;
}

export default function SitesPage() {
  const { clients, setClients, sites, setSites, setExtinguisherGroups } = useClients();
  const [activeNav, setActiveNav] = useState("Sites / Buildings");
  const [statusFilter, setStatusFilter] = useState("All");
  const [clientFilter, setClientFilter] = useState("All clients");
  const [search, setSearch] = useState("");
  const [formSite, setFormSite] = useState(undefined);
  const [detailSite, setDetailSite] = useState(null);
  const [notice, setNotice] = useState("");

  const counts = useMemo(() => ({
    total: sites.length,
    active: sites.filter(site => site.status === "Active").length,
    archived: sites.filter(site => site.status === "Archived").length,
  }), [sites]);

  const visibleSites = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sites.filter(site => {
      const client = clients.find(item => item.id === site.clientId);
      const matchesStatus = statusFilter === "All" || site.status === statusFilter;
      const matchesClient = clientFilter === "All clients" || String(site.clientId) === clientFilter;
      const matchesSearch = !query || [site.name, client?.name || "", client?.company || "", site.address].some(value => value.toLowerCase().includes(query));
      return matchesStatus && matchesClient && matchesSearch;
    });
  }, [sites, clients, statusFilter, clientFilter, search]);

  function saveSite(data) {
    if (formSite) {
      setSites(current => current.map(site => site.id === formSite.id ? { ...site, ...data } : site));
      if (formSite.clientId !== data.clientId) {
        setClients(current => current.map(client => client.id === formSite.clientId
          ? { ...client, sites: Math.max(0, client.sites - 1) }
          : client.id === data.clientId
            ? { ...client, sites: client.sites + 1 }
            : client));
        setExtinguisherGroups(current => current.map(group => group.siteId === formSite.id ? { ...group, clientId: data.clientId } : group));
      }
      setNotice(`${data.name} was updated.`);
    } else {
      setSites(current => [{ id: Date.now(), ...data, extinguisherGroups: 0, status: "Active" }, ...current]);
      setClients(current => current.map(client => client.id === data.clientId ? { ...client, sites: client.sites + 1 } : client));
      setStatusFilter("All");
      setClientFilter("All clients");
      setNotice(`${data.name} was added.`);
    }
    setFormSite(undefined);
  }

  function toggleArchive(id) {
    const site = sites.find(item => item.id === id);
    if (!site) return;
    const nextStatus = site.status === "Active" ? "Archived" : "Active";
    setSites(current => current.map(item => item.id === id ? { ...item, status: nextStatus } : item));
    setDetailSite(current => current?.id === id ? { ...current, status: nextStatus } : current);
    setNotice(`${site.name} was ${nextStatus === "Archived" ? "archived" : "restored"}.`);
  }

  function editSite(site) {
    setDetailSite(null);
    setFormSite(site);
  }

  const onView = site => setDetailSite(site);
  const onEdit = site => editSite(site);
  const onToggleArchive = id => toggleArchive(id);

  return <DashboardFrame activeNav={activeNav} setActiveNav={setActiveNav}>
    <section className="sites-page">
      <div className="sites-page-heading"><div><span className="eyebrow">SERVICE LOCATIONS <i/></span><h1>Sites / Buildings</h1><p>Manage client buildings and service locations.</p></div><button type="button" className="btn btn-primary add-client" onClick={() => setFormSite(null)}><Icon name="plus" size={17}/>Add Building</button></div>

      <section className="clients-summary" aria-label="Building summary">
        <BuildingSummary label="Total Buildings" count={counts.total} tone="blue" selected={statusFilter === "All"} onClick={() => setStatusFilter("All")}/>
        <BuildingSummary label="Active Buildings" count={counts.active} tone="green" selected={statusFilter === "Active"} onClick={() => setStatusFilter("Active")}/>
        <BuildingSummary label="Archived Buildings" count={counts.archived} tone="gray" selected={statusFilter === "Archived"} onClick={() => setStatusFilter("Archived")}/>
      </section>

      <section className="client-list-section" aria-label="Building list">
        <div className="client-list-heading"><div><h2>All buildings <span>{visibleSites.length}</span></h2><p>Service locations across your clients</p></div>
          <label className="client-search"><span className="search-symbol" aria-hidden="true"/><input type="search" aria-label="Search buildings" placeholder="Search buildings..." value={search} onChange={event => setSearch(event.target.value)}/></label>
        </div>
        <div className="site-filter-bar">
          <div className="client-filter-bar" role="group" aria-label="Filter by status">{["All", "Active", "Archived"].map(option => <button type="button" key={option} aria-pressed={statusFilter === option} className={statusFilter === option ? "selected" : ""} onClick={() => setStatusFilter(option)}>{option}<span>{option === "All" ? counts.total : option === "Active" ? counts.active : counts.archived}</span></button>)}</div>
          <label className="client-select-filter"><span>Client</span><select aria-label="Filter by client" value={clientFilter} onChange={event => setClientFilter(event.target.value)}><option>All clients</option>{clients.map(client => <option key={client.id} value={String(client.id)}>{client.company || client.name}</option>)}</select></label>
        </div>
        <div className="clients-table-wrap"><table className="clients-table sites-table"><thead><tr><th>BUILDING / ADDRESS</th><th>CLIENT</th><th>CLIENT PHONE</th><th>EXTINGUISHER GROUPS</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{visibleSites.map(site => <BuildingRow key={site.id} site={site} client={clients.find(client => client.id === site.clientId)} onView={onView} onEdit={onEdit} onToggleArchive={onToggleArchive}/>)}</tbody></table></div>
        <div className="clients-mobile-list">{visibleSites.map(site => <BuildingCard key={site.id} site={site} client={clients.find(client => client.id === site.clientId)} onView={onView} onEdit={onEdit} onToggleArchive={onToggleArchive}/>)}</div>
        {visibleSites.length === 0 && <div className="clients-empty"><span className="empty-icon"><Icon name="building" size={21}/></span><b>No buildings found</b><p>{search ? "Try another building, client, or address." : "There are no buildings matching these filters."}</p>{(search || clientFilter !== "All clients") && <button type="button" onClick={() => { setSearch(""); setClientFilter("All clients"); }}>Clear search and client filter</button>}</div>}
      </section>
      {notice && <div className="client-notice" role="status"><Icon name="check" size={16}/>{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}
      <footer className="page-footer"><span>FlameTrack <b>·</b> Fire safety, kept simple</span><span>Muscat, Oman <i/> GST</span></footer>
    </section>
    {formSite !== undefined && <BuildingForm key={formSite?.id || "new-site"} site={formSite} clients={clients} onClose={() => setFormSite(undefined)} onSave={saveSite}/>}
    {detailSite && <BuildingDetails site={detailSite} client={clients.find(client => client.id === detailSite.clientId)} onClose={() => setDetailSite(null)} onEdit={onEdit} onToggleArchive={onToggleArchive}/>}
  </DashboardFrame>;
}

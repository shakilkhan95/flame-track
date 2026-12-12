"use client";

import { useMemo, useState } from "react";
import DashboardFrame, { Icon } from "../components/dashboard-frame";
import { useClients } from "../components/client-data-provider";

const blankClient = {
  name: "",
  company: "",
  phone: "+968 ",
  email: "",
  notes: "",
};

function initials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function SummaryCard({ label, count, tone, onClick, selected }) {
  return (
    <button
      type="button"
      className={`client-summary-card ${selected ? "selected" : ""}`}
      onClick={onClick}
    >
      <span className={`summary-icon ${tone}`}>
        <Icon
          name={
            label === "Total Clients"
              ? "users"
              : label === "Active Clients"
                ? "check"
                : "archive"
          }
          size={18}
        />
      </span>
      <span className="summary-copy">
        <span>{label}</span>
        <strong>{count}</strong>
      </span>
      <span className="summary-arrow">→</span>
    </button>
  );
}

function ClientStatus({ status }) {
  return (
    <span className={`client-status ${status.toLowerCase()}`}>
      <i />
      {status}
    </span>
  );
}

function ClientActions({ client, onView, onEdit, onToggleArchive }) {
  return (
    <div className="client-row-actions">
      <button
        type="button"
        onClick={() => onView(client)}
        aria-label={`View ${client.name}`}
      >
        View
      </button>
      <button
        type="button"
        onClick={() => onEdit(client)}
        aria-label={`Edit ${client.name}`}
      >
        Edit
      </button>
      {client.status === "Active" ? (
        <button
          type="button"
          className="archive-action"
          onClick={() => onToggleArchive(client.id)}
          aria-label={`Archive ${client.name}`}
        >
          Archive
        </button>
      ) : (
        <button
          type="button"
          className="restore-action"
          onClick={() => onToggleArchive(client.id)}
          aria-label={`Restore ${client.name}`}
        >
          Restore
        </button>
      )}
    </div>
  );
}

function ClientRow({ client, ...actions }) {
  return (
    <tr>
      <td>
        <div className="client-name-cell">
          <span className="client-initials">{initials(client.name)}</span>
          <span>
            <b>{client.name}</b>
            {client.company && <small>{client.company}</small>}
          </span>
        </div>
      </td>
      <td>
        <a
          className="client-contact-link"
          href={`tel:${client.phone.replace(/[\s()-]/g, "")}`}
        >
          {client.phone}
        </a>
      </td>
      <td>
        {client.email ? (
          <a className="client-contact-link" href={`mailto:${client.email}`}>
            {client.email}
          </a>
        ) : (
          <span className="empty-value">—</span>
        )}
      </td>
      <td>
        <span className="site-count">{client.sites}</span>
        <span className="site-label">
          {client.sites === 1 ? "site" : "sites"}
        </span>
      </td>
      <td>
        <ClientStatus status={client.status} />
      </td>
      <td>
        <ClientActions client={client} {...actions} />
      </td>
    </tr>
  );
}

function ClientCard({ client, ...actions }) {
  return (
    <article className="client-mobile-card">
      <div className="client-mobile-heading">
        <div className="client-name-cell">
          <span className="client-initials">{initials(client.name)}</span>
          <span>
            <b>{client.name}</b>
            {client.company && <small>{client.company}</small>}
          </span>
        </div>
        <ClientStatus status={client.status} />
      </div>
      <div className="client-mobile-info">
        <a href={`tel:${client.phone.replace(/[\s()-]/g, "")}`}>
          <Icon name="phone" size={14} />
          {client.phone}
        </a>
        {client.email && (
          <a href={`mailto:${client.email}`}>
            <span className="mail-icon">@</span>
            {client.email}
          </a>
        )}
        <span>
          <Icon name="building" size={14} />
          {client.sites} {client.sites === 1 ? "site" : "sites"}
        </span>
      </div>
      <ClientActions client={client} {...actions} />
    </article>
  );
}

function ClientForm({ client, onClose, onSave }) {
  const [form, setForm] = useState(
    client
      ? {
          name: client.name,
          company: client.company,
          phone: client.phone,
          email: client.email,
          notes: client.notes,
        }
      : blankClient,
  );
  const [error, setError] = useState("");
  const update = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));

  function submit(event) {
    event.preventDefault();
    const phone = form.phone.trim().replace(/[\s()-]/g, "");
    if (!form.name.trim()) return setError("Enter the client’s name.");
    if (!/^\+\d{7,15}$/.test(phone))
      return setError(
        "Enter a valid international number, including country code (for example, +968 9214 6380).",
      );
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setError("Enter a valid email address or leave the field blank.");
    onSave({
      ...form,
      name: form.name.trim(),
      company: form.company.trim(),
      phone,
      email: form.email.trim(),
      notes: form.notes.trim(),
    });
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="client-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-form-title"
      >
        <header className="modal-header">
          <div>
            <span className="modal-kicker">CLIENT INFORMATION</span>
            <h2 id="client-form-title">
              {client ? "Edit client" : "Add client"}
            </h2>
            <p>Keep your customer contact details up to date.</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close form"
          >
            ×
          </button>
        </header>
        <form onSubmit={submit} noValidate>
          <div className="client-form-grid">
            <label className="form-field">
              <span>
                Client name <i>Required</i>
              </span>
              <input
                name="name"
                value={form.name}
                onChange={update}
                placeholder="e.g. Ahmed Al Balushi"
                autoComplete="name"
                autoFocus
              />
            </label>
            <label className="form-field">
              <span>
                Company name <small>Optional</small>
              </span>
              <input
                name="company"
                value={form.company}
                onChange={update}
                placeholder="e.g. ABC Trading LLC"
                autoComplete="organization"
              />
            </label>
            <label className="form-field">
              <span>
                Phone number <i>Required</i>
              </span>
              <input
                name="phone"
                type="tel"
                value={form.phone}
                onChange={update}
                placeholder="+968 9214 6380"
                autoComplete="tel"
              />
              <small>Use +968 for Oman or include another country code.</small>
            </label>
            <label className="form-field">
              <span>
                Email <small>Optional</small>
              </span>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={update}
                placeholder="name@company.com"
                autoComplete="email"
              />
            </label>
            <label className="form-field full-field">
              <span>
                Notes <small>Optional</small>
              </span>
              <textarea
                name="notes"
                value={form.notes}
                onChange={update}
                placeholder="Helpful contact or access notes"
                rows={3}
              />
            </label>
          </div>
          {error && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={15} />
              {error}
            </p>
          )}
          <div className="modal-footer">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="primary-button">
              {client ? "Save changes" : "Add client"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ClientDetails({ client, onClose, onEdit, onToggleArchive }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="client-modal details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-detail-name"
      >
        <header className="modal-header">
          <div className="details-person">
            <span className="client-initials large-initials">
              {initials(client.name)}
            </span>
            <div>
              <span className="modal-kicker">CLIENT DETAILS</span>
              <h2 id="client-detail-name">{client.name}</h2>
              {client.company && <p>{client.company}</p>}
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
            <span>Phone</span>
            <a href={`tel:${client.phone.replace(/[\s()-]/g, "")}`}>
              {client.phone}
            </a>
          </div>
          <div>
            <span>Email</span>
            {client.email ? (
              <a href={`mailto:${client.email}`}>{client.email}</a>
            ) : (
              <b>Not provided</b>
            )}
          </div>
          <div>
            <span>Sites / Buildings</span>
            <b>
              {client.sites} {client.sites === 1 ? "site" : "sites"}
            </b>
          </div>
          <div>
            <span>Status</span>
            <ClientStatus status={client.status} />
          </div>
          <div className="detail-notes">
            <span>Notes</span>
            <p>{client.notes || "No notes added."}</p>
          </div>
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={() => onToggleArchive(client.id)}
          >
            {client.status === "Active" ? "Archive client" : "Restore client"}
          </button>
          <span className="footer-spacer" />
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => onEdit(client)}
          >
            Edit client
          </button>
        </div>
      </section>
    </div>
  );
}

export default function ClientsPage() {
  const { clients, setClients } = useClients();
  const [activeNav, setActiveNav] = useState("Clients");
  const [filter, setFilter] = useState("All clients");
  const [search, setSearch] = useState("");
  const [formClient, setFormClient] = useState(undefined);
  const [detailClient, setDetailClient] = useState(null);
  const [notice, setNotice] = useState("");

  const counts = useMemo(
    () => ({
      total: clients.length,
      active: clients.filter((client) => client.status === "Active").length,
      archived: clients.filter((client) => client.status === "Archived").length,
    }),
    [clients],
  );

  const visibleClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clients.filter((client) => {
      const matchesFilter =
        filter === "All clients" || client.status === filter;
      const matchesSearch =
        !query ||
        [client.name, client.company, client.phone].some((value) =>
          value.toLowerCase().includes(query),
        );
      return matchesFilter && matchesSearch;
    });
  }, [clients, filter, search]);

  function saveClient(data) {
    if (formClient) {
      setClients((current) =>
        current.map((client) =>
          client.id === formClient.id ? { ...client, ...data } : client,
        ),
      );
      setNotice(`${data.name}’s details were updated.`);
    } else {
      setClients((current) => [
        { id: Date.now(), ...data, sites: 0, status: "Active" },
        ...current,
      ]);
      setFilter("All clients");
      setNotice(`${data.name} was added to your clients.`);
    }
    setFormClient(undefined);
  }

  function toggleArchive(id) {
    const client = clients.find((item) => item.id === id);
    if (!client) return;
    const nextStatus = client.status === "Active" ? "Archived" : "Active";
    setClients((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item,
      ),
    );
    setDetailClient((current) =>
      current?.id === id ? { ...current, status: nextStatus } : current,
    );
    setNotice(
      `${client.name} was ${nextStatus === "Archived" ? "archived" : "restored"}.`,
    );
  }

  function editClient(client) {
    setDetailClient(null);
    setFormClient(client);
  }

  const onView = (client) => setDetailClient(client);
  const onEdit = (client) => editClient(client);
  const onToggleArchive = (id) => toggleArchive(id);

  return (
    <DashboardFrame activeNav={activeNav} setActiveNav={setActiveNav}>
      <section className="clients-page">
        <div className="clients-page-heading">
          <div>
            <span className="eyebrow">
              YOUR CONTACTS <i />
            </span>
            <h1>Clients</h1>
            <p>Manage your customers and their contact information.</p>
          </div>
          <button
            type="button"
            className="btn btn-primary add-client"
            onClick={() => setFormClient(null)}
          >
            <Icon name="plus" size={17} />
            Add Client
          </button>
        </div>

        <section className="clients-summary" aria-label="Client summary">
          <SummaryCard
            label="Total Clients"
            count={counts.total}
            tone="blue"
            selected={filter === "All clients"}
            onClick={() => setFilter("All clients")}
          />
          <SummaryCard
            label="Active Clients"
            count={counts.active}
            tone="green"
            selected={filter === "Active"}
            onClick={() => setFilter("Active")}
          />
          <SummaryCard
            label="Archived Clients"
            count={counts.archived}
            tone="gray"
            selected={filter === "Archived"}
            onClick={() => setFilter("Archived")}
          />
        </section>

        <section className="client-list-section" aria-label="Client list">
          <div className="client-list-heading">
            <div>
              <h2>
                All clients <span>{visibleClients.length}</span>
              </h2>
              <p>Your customer directory</p>
            </div>
            <label className="client-search">
              <span className="search-symbol" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search clients"
                placeholder="Search clients..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>
          <div
            className="client-filter-bar"
            role="group"
            aria-label="Filter clients"
          >
            {["All clients", "Active", "Archived"].map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={filter === option}
                className={filter === option ? "selected" : ""}
                onClick={() => setFilter(option)}
              >
                {option}
                <span>
                  {option === "All clients"
                    ? counts.total
                    : option === "Active"
                      ? counts.active
                      : counts.archived}
                </span>
              </button>
            ))}
          </div>
          <div className="clients-table-wrap">
            <table className="clients-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>PHONE NUMBER</th>
                  <th>EMAIL</th>
                  <th>SITES</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {visibleClients.map((client) => (
                  <ClientRow
                    key={client.id}
                    client={client}
                    onView={onView}
                    onEdit={onEdit}
                    onToggleArchive={onToggleArchive}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="clients-mobile-list">
            {visibleClients.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onView={onView}
                onEdit={onEdit}
                onToggleArchive={onToggleArchive}
              />
            ))}
          </div>
          {visibleClients.length === 0 && (
            <div className="clients-empty">
              <span className="empty-icon">
                <Icon name="users" size={21} />
              </span>
              <b>No clients found</b>
              <p>
                {search
                  ? "Try another name, company, or phone number."
                  : "There are no clients in this list yet."}
              </p>
              {search && (
                <button type="button" onClick={() => setSearch("")}>
                  Clear search
                </button>
              )}
            </div>
          )}
        </section>
        {notice && (
          <div className="client-notice" role="status">
            <Icon name="check" size={16} />
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}
        <footer className="page-footer">
          <span>
            FlameTrack <b>·</b> Fire safety, kept simple
          </span>
          <span>
            Muscat, Oman <i /> GST
          </span>
        </footer>
      </section>
      {formClient !== undefined && (
        <ClientForm
          key={formClient?.id || "new-client"}
          client={formClient}
          onClose={() => setFormClient(undefined)}
          onSave={saveClient}
        />
      )}
      {detailClient && (
        <ClientDetails
          client={detailClient}
          onClose={() => setDetailClient(null)}
          onEdit={onEdit}
          onToggleArchive={onToggleArchive}
        />
      )}
    </DashboardFrame>
  );
}

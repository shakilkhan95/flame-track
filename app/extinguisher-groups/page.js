"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import DashboardFrame, { Icon } from "../components/dashboard-frame";
import { useClients } from "../components/client-data-provider";
import {
  formatMaintenanceDate,
  getMaintenanceStatus,
  getMuscatToday,
  getServerDateSnapshot,
  isValidDateOnly,
  subscribeToMuscatDate,
} from "../lib/maintenance";

const extinguisherTypes = ["Dry Powder", "CO2", "Foam", "Water", "Other"];
const serviceTypes = ["Replacement", "Refill", "Inspection", "Maintenance"];
const capacitySuggestions = [
  "1 KG",
  "2 KG",
  "4 KG",
  "5 KG",
  "6 KG",
  "9 KG",
  "12 KG",
  "25 KG",
  "2 L",
  "6 L",
  "9 L",
];
const statusOptions = [
  "Overdue",
  "Due Today",
  "Upcoming",
  "Later",
  "Unscheduled",
];

function GroupStatus({ status }) {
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

function SummaryCard({
  label,
  count,
  icon,
  tone,
  selected,
  onClick,
  suffix = "",
}) {
  const content = (
    <>
      <span className={`summary-icon ${tone}`}>
        <Icon name={icon} size={18} />
      </span>
      <span className="summary-copy">
        <span>{label}</span>
        <strong>
          {count}
          {suffix && <small>{suffix}</small>}
        </strong>
      </span>
      {onClick && <span className="summary-arrow">→</span>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      className={`group-summary-card ${selected ? "selected" : ""}`}
      onClick={onClick}
    >
      {content}
    </button>
  ) : (
    <article className="group-summary-card">{content}</article>
  );
}

function GroupActions({
  group,
  onView,
  onEdit,
  onUpdateService,
  onToggleArchive,
}) {
  return (
    <div className="group-actions">
      <button
        type="button"
        onClick={() => onView(group)}
        aria-label={`View ${group.extinguisherType} group`}
      >
        View
      </button>
      <button
        type="button"
        onClick={() => onEdit(group)}
        aria-label={`Edit ${group.extinguisherType} group`}
      >
        Edit
      </button>
      {!group.archived && (
        <button
          type="button"
          onClick={() => onUpdateService(group)}
          aria-label={`Update service for ${group.extinguisherType} group`}
        >
          Update service
        </button>
      )}
      {group.archived ? (
        <button
          type="button"
          className="restore-action"
          onClick={() => onToggleArchive(group.id)}
        >
          Restore
        </button>
      ) : (
        <button
          type="button"
          className="archive-action"
          onClick={() => onToggleArchive(group.id)}
        >
          Archive
        </button>
      )}
    </div>
  );
}

function GroupRow({ group, client, site, status, dateFormat, ...actions }) {
  return (
    <tr>
      <td>
        <span className="group-type-cell">
          <b>{group.extinguisherType}</b>
          <small>{group.capacity}</small>
        </span>
      </td>
      <td>
        <b className="group-quantity">{group.quantity}</b>
      </td>
      <td>
        <span className="group-client-cell">
          {client?.company || client?.name || "Client unavailable"}
          <small>{client?.name}</small>
        </span>
      </td>
      <td>
        <span className="group-building-cell">
          {site?.name || "Building unavailable"}
          <small>{site?.address}</small>
        </span>
      </td>
      <td>{group.location || <span className="empty-value">—</span>}</td>
      <td>{formatMaintenanceDate(group.lastServiceDate, dateFormat)}</td>
      <td>{formatMaintenanceDate(group.nextDueDate, dateFormat)}</td>
      <td>
        <GroupStatus status={status} />
      </td>
      <td>
        <GroupActions group={group} {...actions} />
      </td>
    </tr>
  );
}

function GroupCard({ group, client, site, status, dateFormat, ...actions }) {
  return (
    <article className="extinguisher-mobile-card">
      <div className="group-mobile-head">
        <span className="group-mobile-type">
          <span className="group-equipment-icon">
            <Icon name="extinguisher" size={17} />
          </span>
          <span>
            <b>{group.extinguisherType}</b>
            <small>
              {group.capacity} · {group.quantity} extinguishers
            </small>
          </span>
        </span>
        <GroupStatus status={status} />
      </div>
      <div className="group-mobile-client">
        <b>{client?.company || client?.name || "Client unavailable"}</b>
        <span>{client?.name}</span>
        <small>{site?.name || "Building unavailable"}</small>
      </div>
      <div className="group-mobile-details">
        <span>
          <small>Location</small>
          <b>{group.location || "Not specified"}</b>
        </span>
        <span>
          <small>Last service</small>
          <b>{formatMaintenanceDate(group.lastServiceDate, dateFormat)}</b>
        </span>
        <span>
          <small>Next due</small>
          <b>{formatMaintenanceDate(group.nextDueDate, dateFormat)}</b>
        </span>
      </div>
      <GroupActions group={group} {...actions} />
    </article>
  );
}

function GroupForm({ group, clients, sites, onClose, onSave }) {
  const [form, setForm] = useState(
    group
      ? {
          clientId: String(group.clientId),
          siteId: String(group.siteId),
          extinguisherType: group.extinguisherType,
          capacity: group.capacity,
          quantity: String(group.quantity),
          location: group.location,
          lastServiceType: group.lastServiceType,
          lastServiceDate: group.lastServiceDate,
          nextDueDate: group.nextDueDate,
          notes: group.notes,
        }
      : {
          clientId: "",
          siteId: "",
          extinguisherType: "Dry Powder",
          capacity: "",
          quantity: "1",
          location: "",
          lastServiceType: "",
          lastServiceDate: "",
          nextDueDate: "",
          notes: "",
        },
  );
  const [error, setError] = useState("");
  const availableSites = sites.filter(
    (site) =>
      String(site.clientId) === form.clientId &&
      (site.status === "Active" || String(site.id) === form.siteId),
  );

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "clientId" ? { siteId: "" } : {}),
    }));
  }

  function submit(event) {
    event.preventDefault();
    const quantity = Number(form.quantity);
    if (!clients.some((client) => client.id === Number(form.clientId)))
      return setError("Select a client.");
    if (
      !sites.some(
        (site) =>
          site.id === Number(form.siteId) &&
          site.clientId === Number(form.clientId),
      )
    )
      return setError("Select a building that belongs to this client.");
    if (!extinguisherTypes.includes(form.extinguisherType))
      return setError("Select an extinguisher type.");
    if (!form.capacity.trim())
      return setError("Enter the extinguisher capacity.");
    if (!Number.isSafeInteger(quantity) || quantity < 1)
      return setError("Quantity must be a positive whole number.");
    if (form.lastServiceType && !serviceTypes.includes(form.lastServiceType))
      return setError("Select a valid service type.");
    if (form.lastServiceDate && !isValidDateOnly(form.lastServiceDate))
      return setError("Enter a valid last service date.");
    if (form.nextDueDate && !isValidDateOnly(form.nextDueDate))
      return setError("Enter a valid due date.");
    onSave({
      ...form,
      clientId: Number(form.clientId),
      siteId: Number(form.siteId),
      capacity: form.capacity.trim(),
      quantity,
      location: form.location.trim(),
      notes: form.notes.trim(),
    });
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="client-modal group-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-form-title"
      >
        <header className="modal-header">
          <div>
            <span className="modal-kicker">EXTINGUISHER GROUP</span>
            <h2 id="group-form-title">
              {group ? "Edit group" : "Add extinguisher group"}
            </h2>
            <p>Track quantities and the latest service dates for a building.</p>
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
                Client <i>Required</i>
              </span>
              <select name="clientId" value={form.clientId} onChange={update}>
                <option value="">Select a client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                    {client.company ? ` (${client.company})` : ""}
                    {client.status === "Archived" ? " (Archived)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>
                Site / building <i>Required</i>
              </span>
              <select
                name="siteId"
                value={form.siteId}
                onChange={update}
                disabled={!form.clientId}
              >
                <option value="">
                  {form.clientId
                    ? "Select a site / building"
                    : "Select a client first"}
                </option>
                {availableSites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                    {site.status === "Archived" ? " (Archived)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>
                Extinguisher type <i>Required</i>
              </span>
              <select
                name="extinguisherType"
                value={form.extinguisherType}
                onChange={update}
              >
                {extinguisherTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>
                Capacity <i>Required</i>
              </span>
              <input
                name="capacity"
                list="group-capacity-options"
                value={form.capacity}
                onChange={update}
                placeholder="e.g. 6 KG"
              />
              <datalist id="group-capacity-options">
                {capacitySuggestions.map((capacity) => (
                  <option value={capacity} key={capacity} />
                ))}
              </datalist>
            </label>
            <label className="form-field">
              <span>
                Quantity <i>Required</i>
              </span>
              <input
                name="quantity"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={form.quantity}
                onChange={update}
              />
            </label>
            <label className="form-field">
              <span>
                Location / floor <small>Optional</small>
              </span>
              <input
                name="location"
                value={form.location}
                onChange={update}
                placeholder="e.g. Ground floor"
              />
            </label>
            <div className="form-section-label">
              LATEST SERVICE INFORMATION <small>Optional</small>
            </div>
            <label className="form-field">
              <span>Last service type</span>
              <select
                name="lastServiceType"
                value={form.lastServiceType}
                onChange={update}
              >
                <option value="">Not recorded</option>
                {serviceTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Last service date</span>
              <input
                name="lastServiceDate"
                type="date"
                value={form.lastServiceDate}
                onChange={update}
              />
            </label>
            <label className="form-field">
              <span>
                Next due date <small>Manual</small>
              </span>
              <input
                name="nextDueDate"
                type="date"
                value={form.nextDueDate}
                onChange={update}
              />
              <small>Set the due date for this group.</small>
            </label>
            <label className="form-field full-field">
              <span>
                Notes <small>Optional</small>
              </span>
              <textarea
                name="notes"
                value={form.notes}
                onChange={update}
                placeholder="Helpful location or access notes"
                rows={2}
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
              {group ? "Save changes" : "Add group"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ServiceUpdateForm({ group, onClose, onSave }) {
  const [form, setForm] = useState({
    lastServiceType: group.lastServiceType || "",
    lastServiceDate: getMuscatToday(),
    nextDueDate: group.nextDueDate || "",
    quantityServiced: String(group.quantity),
  });
  const [error, setError] = useState("");
  const update = (event) =>
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));

  function submit(event) {
    event.preventDefault();
    const quantityServiced = Number(form.quantityServiced);
    if (!serviceTypes.includes(form.lastServiceType))
      return setError("Select the service that was completed.");
    if (!isValidDateOnly(form.lastServiceDate))
      return setError("Enter a valid service date.");
    if (form.nextDueDate && !isValidDateOnly(form.nextDueDate))
      return setError("Enter a valid next due date or leave it blank.");
    if (
      !Number.isSafeInteger(quantityServiced) ||
      quantityServiced < 1 ||
      quantityServiced > group.quantity
    )
      return setError(`Enter a whole number from 1 to ${group.quantity}.`);
    onSave({ ...form, quantityServiced });
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="client-modal group-modal service-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-form-title"
      >
        <header className="modal-header">
          <div>
            <span className="modal-kicker">UPDATE LATEST SERVICE</span>
            <h2 id="service-form-title">Record service</h2>
            <p>
              {group.quantity} × {group.capacity} {group.extinguisherType}{" "}
              extinguishers in this group.
            </p>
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
                Service type <i>Required</i>
              </span>
              <select
                name="lastServiceType"
                value={form.lastServiceType}
                onChange={update}
              >
                <option value="">Select service</option>
                {serviceTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>
                Service date <i>Required</i>
              </span>
              <input
                name="lastServiceDate"
                type="date"
                value={form.lastServiceDate}
                onChange={update}
              />
            </label>
            <label className="form-field">
              <span>
                Next due date <small>Manual</small>
              </span>
              <input
                name="nextDueDate"
                type="date"
                value={form.nextDueDate}
                onChange={update}
              />
              <small>Leave blank if not scheduled.</small>
            </label>
            <label className="form-field">
              <span>
                Extinguishers serviced <i>Required</i>
              </span>
              <input
                name="quantityServiced"
                type="number"
                inputMode="numeric"
                min="1"
                max={group.quantity}
                step="1"
                value={form.quantityServiced}
                onChange={update}
              />
              <small>
                For partial service, the remainder keeps its previous dates.
              </small>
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
              Save service
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function GroupDetails({
  group,
  client,
  site,
  status,
  dateFormat,
  onClose,
  onEdit,
  onUpdateService,
  onToggleArchive,
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="client-modal details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-detail-title"
      >
        <header className="modal-header">
          <div className="details-person">
            <span className="site-icon large-site-icon">
              <Icon name="extinguisher" size={20} />
            </span>
            <div>
              <span className="modal-kicker">GROUP DETAILS</span>
              <h2 id="group-detail-title">
                {group.extinguisherType} · {group.capacity}
              </h2>
              <p>
                {group.quantity} extinguishers ·{" "}
                {site?.name || "Building unavailable"}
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
            <b>{client?.company || client?.name || "Client unavailable"}</b>
          </div>
          <div>
            <span>Site / building</span>
            <b>{site?.name || "Building unavailable"}</b>
          </div>
          <div>
            <span>Location / floor</span>
            <b>{group.location || "Not specified"}</b>
          </div>
          <div>
            <span>Maintenance status</span>
            <GroupStatus status={status} />
          </div>
          <div>
            <span>Last service</span>
            <b>
              {group.lastServiceType || "Not recorded"}
              {group.lastServiceDate
                ? ` · ${formatMaintenanceDate(group.lastServiceDate, dateFormat)}`
                : ""}
            </b>
          </div>
          <div>
            <span>Next due date</span>
            <b>{formatMaintenanceDate(group.nextDueDate, dateFormat)}</b>
          </div>
          <div className="detail-notes">
            <span>Notes</span>
            <p>{group.notes || "No notes added."}</p>
          </div>
        </div>
        <div className="modal-footer">
          {group.archived ? (
            <button
              type="button"
              className="secondary-button"
              onClick={() => onToggleArchive(group.id)}
            >
              Restore group
            </button>
          ) : (
            <>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onToggleArchive(group.id)}
              >
                Archive group
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onUpdateService(group)}
              >
                Update service
              </button>
            </>
          )}
          <span className="footer-spacer" />
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={() => onEdit(group)}
          >
            Edit group
          </button>
        </div>
      </section>
    </div>
  );
}

export default function ExtinguisherGroupsPage() {
  const {
    clients,
    sites,
    setSites,
    extinguisherGroups: groups,
    setExtinguisherGroups: setGroups,
    preferences,
  } = useClients();
  const [activeNav, setActiveNav] = useState("Extinguisher Groups");
  const [scope, setScope] = useState("Active");
  const [clientFilter, setClientFilter] = useState("All clients");
  const [siteFilter, setSiteFilter] = useState("All buildings");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [search, setSearch] = useState("");
  const [formGroup, setFormGroup] = useState(undefined);
  const [serviceGroup, setServiceGroup] = useState(null);
  const [detailGroup, setDetailGroup] = useState(null);
  const [notice, setNotice] = useState("");
  const today = useSyncExternalStore(
    subscribeToMuscatDate,
    getMuscatToday,
    getServerDateSnapshot,
  );

  const activeGroups = useMemo(
    () => groups.filter((group) => !group.archived),
    [groups],
  );
  const groupCounts = useMemo(() => {
    const counts = {
      quantity: 0,
      groups: activeGroups.length,
      overdue: 0,
      today: 0,
      upcoming: 0,
    };
    activeGroups.forEach((group) => {
      counts.quantity += group.quantity;
      const status = getMaintenanceStatus(
        group.nextDueDate,
        today,
        preferences.upcomingMaintenanceWindowDays,
      );
      if (status === "Overdue") counts.overdue += 1;
      if (status === "Due Today") counts.today += 1;
      if (status === "Upcoming") counts.upcoming += 1;
    });
    return counts;
  }, [activeGroups, today, preferences.upcomingMaintenanceWindowDays]);

  const clientSites = useMemo(
    () =>
      sites.filter(
        (site) =>
          clientFilter === "All clients" ||
          String(site.clientId) === clientFilter,
      ),
    [sites, clientFilter],
  );
  const visibleGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    return groups
      .filter((group) => {
        const client = clients.find((item) => item.id === group.clientId);
        const site = sites.find((item) => item.id === group.siteId);
        const status = getMaintenanceStatus(
          group.nextDueDate,
          today,
          preferences.upcomingMaintenanceWindowDays,
        );
        return (
          group.archived === (scope === "Archived") &&
          (clientFilter === "All clients" ||
            String(group.clientId) === clientFilter) &&
          (siteFilter === "All buildings" ||
            String(group.siteId) === siteFilter) &&
          (typeFilter === "All types" ||
            group.extinguisherType === typeFilter) &&
          (statusFilter === "All statuses" || status === statusFilter) &&
          (!query ||
            [
              client?.name || "",
              client?.company || "",
              site?.name || "",
              group.location || "",
            ].some((value) => value.toLowerCase().includes(query)))
        );
      })
      .map((group) => ({
        group,
        client: clients.find((item) => item.id === group.clientId),
        site: sites.find((item) => item.id === group.siteId),
        status: getMaintenanceStatus(
          group.nextDueDate,
          today,
          preferences.upcomingMaintenanceWindowDays,
        ),
      }));
  }, [
    groups,
    clients,
    sites,
    scope,
    clientFilter,
    siteFilter,
    typeFilter,
    statusFilter,
    search,
    today,
    preferences.upcomingMaintenanceWindowDays,
  ]);

  function changeClientFilter(value) {
    setClientFilter(value);
    setSiteFilter("All buildings");
  }

  function saveGroup(data) {
    if (formGroup) {
      if (!formGroup.archived && formGroup.siteId !== data.siteId) {
        setSites((current) =>
          current.map((site) =>
            site.id === formGroup.siteId
              ? {
                  ...site,
                  extinguisherGroups: Math.max(0, site.extinguisherGroups - 1),
                }
              : site.id === data.siteId
                ? { ...site, extinguisherGroups: site.extinguisherGroups + 1 }
                : site,
          ),
        );
      }
      setGroups((current) =>
        current.map((group) =>
          group.id === formGroup.id
            ? { ...group, ...data, updatedAt: new Date().toISOString() }
            : group,
        ),
      );
      setNotice("Extinguisher group updated.");
    } else {
      const newGroup = {
        id: Date.now(),
        ...data,
        updatedAt: new Date().toISOString(),
        archived: false,
      };
      setGroups((current) => [newGroup, ...current]);
      setSites((current) =>
        current.map((site) =>
          site.id === data.siteId
            ? { ...site, extinguisherGroups: site.extinguisherGroups + 1 }
            : site,
        ),
      );
      setScope("Active");
      setClientFilter("All clients");
      setSiteFilter("All buildings");
      setTypeFilter("All types");
      setStatusFilter("All statuses");
      setSearch("");
      setNotice("Extinguisher group added.");
    }
    setFormGroup(undefined);
  }

  function toggleArchive(id) {
    const group = groups.find((item) => item.id === id);
    if (!group) return;
    const archived = !group.archived;
    setGroups((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, archived, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
    setSites((current) =>
      current.map((site) =>
        site.id === group.siteId
          ? {
              ...site,
              extinguisherGroups: Math.max(
                0,
                site.extinguisherGroups + (archived ? -1 : 1),
              ),
            }
          : site,
      ),
    );
    setDetailGroup((current) =>
      current?.id === id ? { ...current, archived } : current,
    );
    setNotice(
      `${group.extinguisherType} group ${archived ? "archived" : "restored"}.`,
    );
  }

  function saveService(data) {
    const { quantityServiced, ...service } = data;
    const now = new Date().toISOString();
    setGroups((current) => {
      const updated = current.map((group) =>
        group.id === serviceGroup.id
          ? {
              ...group,
              quantity: quantityServiced,
              lastServiceType: service.lastServiceType,
              lastServiceDate: service.lastServiceDate,
              nextDueDate: service.nextDueDate,
              updatedAt: now,
            }
          : group,
      );
      if (quantityServiced < serviceGroup.quantity) {
        updated.unshift({
          ...serviceGroup,
          id: Date.now(),
          quantity: serviceGroup.quantity - quantityServiced,
          updatedAt: now,
          archived: false,
        });
      }
      return updated;
    });
    if (quantityServiced < serviceGroup.quantity) {
      setSites((current) =>
        current.map((site) =>
          site.id === serviceGroup.siteId
            ? { ...site, extinguisherGroups: site.extinguisherGroups + 1 }
            : site,
        ),
      );
      setNotice(
        `${quantityServiced} serviced; ${serviceGroup.quantity - quantityServiced} moved to a separate group with its previous dates.`,
      );
    } else {
      setNotice("Latest service information updated.");
    }
    setServiceGroup(null);
  }

  function editGroup(group) {
    setDetailGroup(null);
    setFormGroup(group);
  }

  const onView = (group) => setDetailGroup(group);
  const onEdit = (group) => editGroup(group);
  const onUpdateService = (group) => {
    setDetailGroup(null);
    setServiceGroup(group);
  };
  const onToggleArchive = (id) => toggleArchive(id);
  const archivedCount = groups.filter((group) => group.archived).length;

  return (
    <DashboardFrame activeNav={activeNav} setActiveNav={setActiveNav}>
      <section className="groups-page">
        <div className="groups-page-heading">
          <div>
            <span className="eyebrow">
              EQUIPMENT REGISTER <i />
            </span>
            <h1>Extinguisher Groups</h1>
            <p>
              Track extinguisher quantities, service information, and
              maintenance due dates.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary add-client"
            onClick={() => setFormGroup(null)}
          >
            <Icon name="plus" size={17} />
            Add Extinguisher Group
          </button>
        </div>

        <section
          className="groups-summary"
          aria-label="Extinguisher group summary"
        >
          <SummaryCard
            label="Total Extinguishers"
            count={groupCounts.quantity}
            icon="extinguisher"
            tone="blue"
            suffix="units"
          />
          <SummaryCard
            label="Total Groups"
            count={groupCounts.groups}
            icon="building"
            tone="violet"
          />
          <SummaryCard
            label="Overdue"
            count={groupCounts.overdue}
            icon="alert"
            tone="red"
            selected={statusFilter === "Overdue"}
            onClick={() => {
              setScope("Active");
              setStatusFilter("Overdue");
            }}
          />
          <SummaryCard
            label="Due Today"
            count={groupCounts.today}
            icon="calendar"
            tone="orange"
            selected={statusFilter === "Due Today"}
            onClick={() => {
              setScope("Active");
              setStatusFilter("Due Today");
            }}
          />
          <SummaryCard
            label="Upcoming"
            count={groupCounts.upcoming}
            icon="clock"
            tone="green"
            selected={statusFilter === "Upcoming"}
            onClick={() => {
              setScope("Active");
              setStatusFilter("Upcoming");
            }}
          />
        </section>

        <section
          className="client-list-section groups-list-section"
          aria-label="Extinguisher groups"
        >
          <div className="client-list-heading">
            <div>
              <h2>
                Extinguisher groups <span>{visibleGroups.length}</span>
              </h2>
              <p>Groups are tracked by type, capacity, and quantity</p>
            </div>
            <label className="client-search">
              <span className="search-symbol" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search groups"
                placeholder="Search client, building, location..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>
          <div className="group-filter-area">
            <div
              className="group-scope-tabs"
              role="group"
              aria-label="Group archive filter"
            >
              <button
                type="button"
                className={scope === "Active" ? "selected" : ""}
                aria-pressed={scope === "Active"}
                onClick={() => setScope("Active")}
              >
                Active groups<span>{groupCounts.groups}</span>
              </button>
              <button
                type="button"
                className={scope === "Archived" ? "selected" : ""}
                aria-pressed={scope === "Archived"}
                onClick={() => setScope("Archived")}
              >
                Archived<span>{archivedCount}</span>
              </button>
            </div>
            <div className="group-filter-selects">
              <label>
                <span>Client</span>
                <select
                  aria-label="Filter by client"
                  value={clientFilter}
                  onChange={(event) => changeClientFilter(event.target.value)}
                >
                  <option>All clients</option>
                  {clients.map((client) => (
                    <option key={client.id} value={String(client.id)}>
                      {client.company || client.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Building</span>
                <select
                  aria-label="Filter by building"
                  value={siteFilter}
                  onChange={(event) => setSiteFilter(event.target.value)}
                >
                  <option>All buildings</option>
                  {clientSites.map((site) => (
                    <option key={site.id} value={String(site.id)}>
                      {site.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Type</span>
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
                <span>Maintenance</span>
                <select
                  aria-label="Filter by maintenance status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option>All statuses</option>
                  {statusOptions.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="groups-table-wrap">
            <table className="groups-table">
              <thead>
                <tr>
                  <th>TYPE / CAPACITY</th>
                  <th>QTY</th>
                  <th>CLIENT</th>
                  <th>SITE / BUILDING</th>
                  <th>LOCATION</th>
                  <th>LAST SERVICE</th>
                  <th>NEXT DUE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {visibleGroups.map(({ group, client, site, status }) => (
                  <GroupRow
                    key={group.id}
                    group={group}
                    client={client}
                    site={site}
                    status={status}
                    dateFormat={preferences.dateFormat}
                    onView={onView}
                    onEdit={onEdit}
                    onUpdateService={onUpdateService}
                    onToggleArchive={onToggleArchive}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="groups-mobile-list">
            {visibleGroups.map(({ group, client, site, status }) => (
              <GroupCard
                key={group.id}
                group={group}
                client={client}
                site={site}
                status={status}
                dateFormat={preferences.dateFormat}
                onView={onView}
                onEdit={onEdit}
                onUpdateService={onUpdateService}
                onToggleArchive={onToggleArchive}
              />
            ))}
          </div>
          {visibleGroups.length === 0 && (
            <div className="clients-empty">
              <span className="empty-icon">
                <Icon name="extinguisher" size={21} />
              </span>
              <b>No groups found</b>
              <p>Try adjusting the search or filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setClientFilter("All clients");
                  setSiteFilter("All buildings");
                  setTypeFilter("All types");
                  setStatusFilter("All statuses");
                }}
              >
                Clear filters
              </button>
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
      {formGroup !== undefined && (
        <GroupForm
          key={formGroup?.id || "new-group"}
          group={formGroup}
          clients={clients}
          sites={sites}
          onClose={() => setFormGroup(undefined)}
          onSave={saveGroup}
        />
      )}
      {serviceGroup && (
        <ServiceUpdateForm
          key={serviceGroup.id}
          group={serviceGroup}
          onClose={() => setServiceGroup(null)}
          onSave={saveService}
        />
      )}
      {detailGroup && (
        <GroupDetails
          group={detailGroup}
          client={clients.find((client) => client.id === detailGroup.clientId)}
          site={sites.find((site) => site.id === detailGroup.siteId)}
          status={getMaintenanceStatus(
            detailGroup.nextDueDate,
            today,
            preferences.upcomingMaintenanceWindowDays,
          )}
          dateFormat={preferences.dateFormat}
          onClose={() => setDetailGroup(null)}
          onEdit={onEdit}
          onUpdateService={onUpdateService}
          onToggleArchive={onToggleArchive}
        />
      )}
    </DashboardFrame>
  );
}

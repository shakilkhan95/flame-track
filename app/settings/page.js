"use client";

import { useState } from "react";
import DashboardFrame, { Icon } from "../components/dashboard-frame";
import { useClients } from "../components/client-data-provider";
import { defaultWhatsAppMessageTemplate, initialPreferences, initialTechnicianProfile } from "../data/settings";
import { createCSV, createFlameTrackBackup, clientCSVHeaders, siteCSVHeaders, extinguisherGroupCSVHeaders, getMuscatFilenameDate } from "../lib/settings-export";
import { normalizeWhatsAppPhone } from "../lib/whatsapp";

const dateFormats = [
  { value: "d MMM yyyy", label: "9 Dec 2026" },
  { value: "dd/MM/yyyy", label: "09/12/2026" },
  { value: "yyyy-MM-dd", label: "2026-12-09" },
];
const regionalPreferenceFields = ["defaultCountryCode", "allowInternationalNumbers", "timeZone", "dateFormat"];
const reminderPreferenceFields = ["upcomingMaintenanceWindowDays", "whatsappMessageTemplate"];

function selectPreferenceFields(source, fields) {
  return Object.fromEntries(fields.map(field => [field, source[field]]));
}

function SettingsCard({ title, description, children, className = "" }) {
  return <section className={`settings-card ${className}`}>
    <header className="settings-card-heading"><div><h2>{title}</h2><p>{description}</p></div></header>
    {children}
  </section>;
}

function SettingsNotice({ notice, onDismiss }) {
  if (!notice) return null;
  return <div className={`settings-notice ${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
    <span>{notice.message}</span>
    <button type="button" onClick={onDismiss} aria-label="Dismiss message">×</button>
  </div>;
}

function copyRecord(record) {
  return { ...record };
}

function validateProfile(profile, preferences) {
  if (!profile.name.trim()) return { error: "Enter the technician’s name." };
  if (!/^\+[1-9]\d{0,3}$/.test(preferences.defaultCountryCode.trim())) return { error: "Enter a country calling code such as +968." };

  const phone = normalizeWhatsAppPhone(profile.phone, preferences.defaultCountryCode);
  if (!phone) return { error: "Enter a valid phone number with a country code, or an 8-digit local number." };
  if (!preferences.allowInternationalNumbers && !phone.startsWith(preferences.defaultCountryCode.replace(/\D/g, ""))) {
    return { error: `Use a number with the selected ${preferences.defaultCountryCode} country code.` };
  }
  const email = profile.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address or leave it blank." };

  return {
    value: {
      ...profile,
      name: profile.name.trim(),
      phone: `+${phone}`,
      email,
      companyName: profile.companyName.trim(),
    },
  };
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SettingsPage() {
  const {
    clients, sites, extinguisherGroups,
    technicianProfile, setTechnicianProfile,
    preferences, setPreferences,
  } = useClients();
  const [profileForm, setProfileForm] = useState(() => copyRecord(technicianProfile));
  const [regionalForm, setRegionalForm] = useState(() => selectPreferenceFields(preferences, regionalPreferenceFields));
  const [reminderForm, setReminderForm] = useState(() => selectPreferenceFields(preferences, reminderPreferenceFields));
  const [profileError, setProfileError] = useState("");
  const [regionalError, setRegionalError] = useState("");
  const [reminderError, setReminderError] = useState("");
  const [notice, setNotice] = useState(null);

  function updateProfile(event) {
    setProfileForm(current => ({ ...current, [event.target.name]: event.target.value }));
    setProfileError("");
    setNotice(null);
  }

  function updatePreference(event, setForm, setError) {
    const { name, value, type, checked } = event.target;
    setForm(current => ({ ...current, [name]: type === "checkbox" ? checked : name === "upcomingMaintenanceWindowDays" ? Number(value) : value }));
    setError("");
    setNotice(null);
  }

  function saveProfile(event) {
    event.preventDefault();
    const result = validateProfile(profileForm, preferences);
    if (result.error) {
      setProfileError(result.error);
      return;
    }
    setTechnicianProfile(result.value);
    setProfileForm(result.value);
    setProfileError("");
    setNotice({ type: "success", message: "Technician profile saved for this application session." });
  }

  function resetProfile() {
    const defaults = copyRecord(initialTechnicianProfile);
    setTechnicianProfile(defaults);
    setProfileForm(defaults);
    setProfileError("");
    setNotice({ type: "info", message: "Technician profile reset to its defaults for this session." });
  }

  function saveRegionalPreferences(event) {
    event.preventDefault();
    if (!/^\+[1-9]\d{0,3}$/.test(regionalForm.defaultCountryCode.trim())) {
      setRegionalError("Enter a country calling code such as +968.");
      return;
    }
    if (!dateFormats.some(format => format.value === regionalForm.dateFormat)) {
      setRegionalError("Choose a supported date format.");
      return;
    }

    const savedRegionalPreferences = { ...regionalForm, defaultCountryCode: regionalForm.defaultCountryCode.trim() };
    setPreferences(current => ({ ...current, ...savedRegionalPreferences }));
    setRegionalForm(savedRegionalPreferences);
    setRegionalError("");
    setNotice({ type: "success", message: "Regional preferences saved for this application session." });
  }

  function resetRegionalPreferences() {
    const defaults = selectPreferenceFields(initialPreferences, regionalPreferenceFields);
    setPreferences(current => ({ ...current, ...defaults }));
    setRegionalForm(defaults);
    setRegionalError("");
    setNotice({ type: "info", message: "Regional preferences reset to their defaults for this session." });
  }

  function saveReminderPreferences(event) {
    event.preventDefault();
    if (![14, 30, 60, 90].includes(reminderForm.upcomingMaintenanceWindowDays)) {
      setReminderError("Choose a supported upcoming maintenance window.");
      return;
    }
    if (!reminderForm.whatsappMessageTemplate.trim()) {
      setReminderError("The WhatsApp reminder template cannot be empty.");
      return;
    }

    setPreferences(current => ({ ...current, ...reminderForm }));
    setReminderError("");
    setNotice({ type: "success", message: "Reminder preferences saved for this application session." });
  }

  function resetReminderPreferences() {
    const defaults = selectPreferenceFields(initialPreferences, reminderPreferenceFields);
    setPreferences(current => ({ ...current, ...defaults }));
    setReminderForm(defaults);
    setReminderError("");
    setNotice({ type: "info", message: "Reminder preferences reset to their defaults for this session." });
  }

  function resetMessageTemplate() {
    setReminderForm(current => ({ ...current, whatsappMessageTemplate: defaultWhatsAppMessageTemplate }));
    setReminderError("");
    setNotice({ type: "info", message: "Default message restored in the form. Save preferences to apply it." });
  }

  function exportData(kind) {
    const date = getMuscatFilenameDate();
    const exports = {
      json: {
        filename: `flametrack-backup-${date}.json`,
        content: createFlameTrackBackup({ clients, sites, extinguisherGroups, technicianProfile, preferences }),
        mimeType: "application/json;charset=utf-8",
        label: "JSON backup",
        count: clients.length + sites.length + extinguisherGroups.length,
      },
      clients: {
        filename: `flametrack-clients-${date}.csv`,
        content: `\uFEFF${createCSV(clientCSVHeaders, clients)}`,
        mimeType: "text/csv;charset=utf-8",
        label: "Clients CSV",
        count: clients.length,
      },
      sites: {
        filename: `flametrack-buildings-${date}.csv`,
        content: `\uFEFF${createCSV(siteCSVHeaders, sites)}`,
        mimeType: "text/csv;charset=utf-8",
        label: "Sites / Buildings CSV",
        count: sites.length,
      },
      groups: {
        filename: `flametrack-extinguisher-groups-${date}.csv`,
        content: `\uFEFF${createCSV(extinguisherGroupCSVHeaders, extinguisherGroups)}`,
        mimeType: "text/csv;charset=utf-8",
        label: "Extinguisher groups CSV",
        count: extinguisherGroups.length,
      },
    };

    try {
      const file = exports[kind];
      downloadFile(file.filename, file.content, file.mimeType);
      const emptyCSV = kind !== "json" && file.count === 0;
      setNotice({
        type: "success",
        message: emptyCSV
          ? `${file.label} download started with column headers; there are no records to export.`
          : `${file.label} download started (${file.count} record${file.count === 1 ? "" : "s"}).`,
      });
    } catch {
      setNotice({ type: "error", message: "The export could not be started. Try again in a supported browser." });
    }
  }

  return <DashboardFrame activeNav="Settings" setActiveNav={() => {}}>
    <section className="settings-page">
      <div className="settings-page-heading">
        <div><span className="eyebrow">YOUR WORKSPACE <i/></span><h1>Settings</h1><p>Manage your technician profile, regional preferences, and data exports.</p></div>
        <span className="settings-session-label"><Icon name="clock" size={14}/>Saved for this session</span>
      </div>
      <div className="settings-session-note" role="note">Settings are kept in application memory and reset when the app reloads. No account, database, or cloud service is connected.</div>
      <SettingsNotice notice={notice} onDismiss={() => setNotice(null)}/>

      <div className="settings-grid">
        <SettingsCard title="Technician profile" description="Contact details shown in the FlameTrack workspace." className="settings-profile-card">
          <form onSubmit={saveProfile} noValidate>
            <div className="settings-form-grid">
              <label className="settings-field"><span>Technician name <i>Required</i></span><input name="name" value={profileForm.name} onChange={updateProfile} autoComplete="name" required/></label>
              <label className="settings-field"><span>Phone number <i>Required</i></span><input name="phone" type="tel" value={profileForm.phone} onChange={updateProfile} autoComplete="tel" placeholder="+968 9214 6380" required/><small>Use {preferences.defaultCountryCode} or include an international calling code.</small></label>
              <label className="settings-field"><span>Email address <small>Optional</small></span><input name="email" type="email" value={profileForm.email} onChange={updateProfile} autoComplete="email" placeholder="name@example.com"/></label>
              <label className="settings-field"><span>Company name <small>Optional</small></span><input name="companyName" value={profileForm.companyName} onChange={updateProfile} autoComplete="organization" placeholder="Company or service name"/></label>
            </div>
            {profileError && <p className="settings-form-error" role="alert">{profileError}</p>}
            <div className="settings-actions"><button className="settings-secondary-button" type="button" onClick={resetProfile}>Reset profile</button><button className="settings-primary-button" type="submit">Save profile</button></div>
          </form>
        </SettingsCard>

        <SettingsCard title="Regional preferences" description="Set the defaults used for contact details and dates.">
          <form onSubmit={saveRegionalPreferences} noValidate>
            <div className="settings-form-grid">
              <label className="settings-field"><span>Default country calling code</span><input name="defaultCountryCode" type="tel" value={regionalForm.defaultCountryCode} onChange={event => updatePreference(event, setRegionalForm, setRegionalError)} placeholder="+968"/><small>Oman (+968) is the default. Use + and 1–4 digits.</small></label>
              <label className="settings-field settings-readonly-field"><span>Time zone</span><input value="Asia/Muscat" readOnly aria-readonly="true"/><small>Maintenance dates use Oman local time.</small></label>
              <label className="settings-field"><span>Date format</span><select name="dateFormat" value={regionalForm.dateFormat} onChange={event => updatePreference(event, setRegionalForm, setRegionalError)}>{dateFormats.map(format => <option value={format.value} key={format.value}>{format.label}</option>)}</select></label>
              <label className="settings-checkbox-field"><input name="allowInternationalNumbers" type="checkbox" checked={regionalForm.allowInternationalNumbers} onChange={event => updatePreference(event, setRegionalForm, setRegionalError)}/><span><b>Allow international phone numbers</b><small>Accept numbers with a country calling code other than the default.</small></span></label>
            </div>
            {regionalError && <p className="settings-form-error" role="alert">{regionalError}</p>}
            <div className="settings-actions"><button className="settings-secondary-button" type="button" onClick={resetRegionalPreferences}>Reset regional preferences</button><button className="settings-primary-button" type="submit">Save regional preferences</button></div>
          </form>
        </SettingsCard>

        <SettingsCard title="Reminder preferences" description="Choose the upcoming window and edit your WhatsApp draft template." className="settings-reminder-card">
          <form onSubmit={saveReminderPreferences} noValidate>
            <label className="settings-field settings-window-field"><span>Upcoming maintenance window</span><select name="upcomingMaintenanceWindowDays" value={reminderForm.upcomingMaintenanceWindowDays} onChange={event => updatePreference(event, setReminderForm, setReminderError)}><option value={14}>14 days</option><option value={30}>30 days</option><option value={60}>60 days</option><option value={90}>90 days</option></select><small>Used by the Extinguisher Groups and Reminders pages to label upcoming due dates.</small></label>
            <label className="settings-field settings-template-field"><span>Default WhatsApp reminder message</span><textarea name="whatsappMessageTemplate" value={reminderForm.whatsappMessageTemplate} onChange={event => updatePreference(event, setReminderForm, setReminderError)} rows={9} maxLength={1200}/><small>Placeholders: <code>{"{{clientName}}"}</code>, <code>{"{{buildingName}}"}</code>, <code>{"{{extinguisherType}}"}</code>, <code>{"{{capacity}}"}</code>, <code>{"{{quantity}}"}</code>, and <code>{"{{dueDate}}"}</code>.</small></label>
            {reminderError && <p className="settings-form-error" role="alert">{reminderError}</p>}
            <div className="settings-actions settings-reminder-actions"><button className="settings-text-button" type="button" onClick={resetMessageTemplate}>Reset message template</button><span className="settings-actions-spacer"/><button className="settings-secondary-button" type="button" onClick={resetReminderPreferences}>Reset reminder preferences</button><button className="settings-primary-button" type="submit">Save reminder preferences</button></div>
          </form>
        </SettingsCard>

        <SettingsCard title="Data backup and export" description="Download the current in-memory records. Exports stay on this device; store downloaded files carefully.">
          <div className="settings-export-list">
            <div className="settings-export-row"><span><b>All application data</b><small>JSON backup with profile, preferences, and related record IDs.</small></span><button type="button" onClick={() => exportData("json")}>Export JSON <Icon name="arrow" size={14}/></button></div>
            <div className="settings-export-row"><span><b>Clients</b><small>Names, contact fields, status, and client IDs.</small></span><button type="button" onClick={() => exportData("clients")}>Export CSV <Icon name="arrow" size={14}/></button></div>
            <div className="settings-export-row"><span><b>Sites / Buildings</b><small>Building details with associated client IDs.</small></span><button type="button" onClick={() => exportData("sites")}>Export CSV <Icon name="arrow" size={14}/></button></div>
            <div className="settings-export-row"><span><b>Extinguisher groups</b><small>Group details with client and building IDs; no serial numbers.</small></span><button type="button" onClick={() => exportData("groups")}>Export CSV <Icon name="arrow" size={14}/></button></div>
          </div>
          <p className="settings-export-safety">Exports include business contact information but exclude authentication credentials and secrets.</p>
        </SettingsCard>

        <SettingsCard title="About FlameTrack" description="Simple maintenance tracking for fire extinguisher service work." className="settings-about-card">
          <div className="settings-about-brand"><span className="brand-symbol"><Icon name="extinguisher" size={20}/></span><span><b>FlameTrack</b><small>Fire Extinguisher Maintenance Tracker</small></span></div>
          <dl className="settings-about-details"><div><dt>Version</dt><dd>1.0.0</dd></div><div><dt>Designed for</dt><dd>Single-technician use</dd></div><div><dt>Region</dt><dd>Oman · Asia/Muscat</dd></div></dl>
          <p className="settings-about-copy">Keep client sites, extinguisher groups, and maintenance due dates organized in one simple workspace. Reminders are prepared for manual follow-up; FlameTrack does not send messages automatically.</p>
        </SettingsCard>
      </div>
      <footer className="page-footer"><span>FlameTrack <b>·</b> Fire safety, kept simple</span><span>Muscat, Oman <i/> GST</span></footer>
    </section>
  </DashboardFrame>;
}

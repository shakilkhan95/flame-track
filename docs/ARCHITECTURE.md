# FlameTrack Architecture

This document describes the architecture implemented in this repository. It distinguishes the current prototype from functionality that is incomplete or only a possible future direction. It does not define a target architecture or claim that planned capabilities already exist.

## 1. Project Overview

FlameTrack is a fire extinguisher maintenance tracker for a technician. The implemented interface organizes clients, their buildings or service sites, extinguisher groups and quantities, latest service details, due dates, and manual WhatsApp reminders.

The current project is a **front-end prototype with local mock data**. Its Dashboard, Clients, Sites / Buildings, Extinguisher Groups, Reminders, and Settings pages are implemented. Management changes, technician profile details, and preferences are kept in React state and are not persisted to a database or browser storage.

The product model tracks extinguisher groups and their quantities; it does not model individual serial-numbered extinguishers or service history. A service update edits the group's latest service fields. Partial servicing creates a separate group for the remaining units so they can retain their previous dates.

## 2. Technology Stack

Versions below are the installed dependency versions observed in the project at the time of the repository audit. `package.json` declares semver ranges for some packages.

| Area | Technology | Version / evidence |
| --- | --- | --- |
| Application framework | Next.js App Router | Next.js 16.5.1 (`next` is pinned in `package.json`) |
| UI runtime | React and React DOM | 19.3.1 |
| Language | JavaScript with ES modules | `.js` pages and utilities; no TypeScript configuration |
| Styling | Tailwind CSS | 4.3.3 |
| CSS component plugin | DaisyUI | 5.8.3; loaded from `app/globals.css` |
| Server authentication | Better Auth | 1.7.30 |
| Authentication database adapter | `@better-auth/mongo-adapter` | 1.7.30 |
| MongoDB driver | `mongodb` | 7.10.0 |
| Linting | ESLint and `eslint-config-next` | ESLint 10.16.0; config 16.5.1 |
| Tailwind integration | `@tailwindcss/turbopack` | 4.3.3; configured in `next.config.mjs` |

No icon package is installed. `app/components/dashboard-frame.js` renders inline SVG icons. No charting, testing, formatting, or application data-fetching library is configured.

## 3. Folder Structure

```text
app/
  api/auth/[...all]/route.js   Better Auth GET and POST route handlers
  clients/page.js              Client management UI
  components/
    client-data-provider.js    In-memory React context for clients, sites, groups, profile, preferences
    dashboard-frame.js         Shared dashboard shell, sidebar, header, navigation, icons
  data/
    clients.js                 Initial mock clients
    dashboard.js               Shared sidebar and mobile navigation items
    extinguisher-groups.js     Initial mock extinguisher groups derived from sites
    sites.js                   Initial mock buildings / service sites
    settings.js                Initial technician profile and preference defaults
  extinguisher-groups/page.js  Extinguisher group management and latest service updates
  lib/
    auth.js                    Better Auth server configuration and MongoDB adapter
    auth-client.js             Better Auth browser client configuration/exports
    maintenance.js             Muscat date, due-status, category, count, and formatting helpers
    settings-export.js         JSON backup and CSV serialization helpers
    whatsapp.js                Phone normalization and Click-to-Chat URL generation
  reminders/page.js            Reminder list derived from groups and relationships
  settings/page.js             Technician profile, preferences, and local exports
  sites/page.js                Building / site management UI
  globals.css                  Tailwind/DaisyUI imports and application styles
  layout.js                    Root layout, metadata, global CSS, data provider
  page.js                      Dashboard route (`/`)
public/                         Static assets (mostly Next.js starter SVGs)
docs/                           Architecture documentation
```

Project-level files:

- `package.json` and `package-lock.json`: scripts and dependency declarations / lockfile.
- `next.config.mjs`: Next.js experimental options and Tailwind Turbopack CSS loader configuration.
- `eslint.config.mjs`: ESLint configuration based on Next.js Core Web Vitals rules.
- `jsconfig.json`: `@/*` path alias mapped to the project root (`./*`).
- `AGENTS.md`: repository instructions related to the installed Next.js version and agent feedback workflow.
- `README.md`: currently the default create-next-app README, rather than FlameTrack-specific setup documentation.

## 4. Application Architecture

### App Router and UI shell

Next.js routes are file-system based under `app/`. `app/layout.js` is the root layout: it imports the global stylesheet and wraps route content in `ClientDataProvider`. `app/page.js` renders the Dashboard at `/`; the other `page.js` files map to their corresponding route names. These pages use client-side React state for interactive controls and mock-data edits.

`DashboardFrame` provides the shared shell: sidebar, header, desktop and mobile navigation, and inline SVG icons. It links to Dashboard, Clients, Sites / Buildings, Extinguishers, Reminders, and Settings.

### Shared state

`ClientDataProvider` creates one React context containing `clients`, `sites`, and `extinguisherGroups`, plus their React state setters. The state is initialized from `app/data/clients.js`, `app/data/sites.js`, and `app/data/extinguisher-groups.js`. `useClients()` reads this context and throws if used outside the provider.

This context is an in-memory prototype store. It is not a backend, database abstraction, cache, or persistence layer. Reloading the application reinitializes values from the mock-data modules.

### API routes and communication

The only API route in the repository is `app/api/auth/[...all]/route.js`, which exposes Better Auth `GET` and `POST` handlers. The management pages do not make API requests; they read and update React Context directly. There are no domain API endpoints, server actions, or database calls for client, site, group, or reminder management.

The route imports `@/app/lib/auth`. Since `jsconfig.json` maps `@/*` to the repository root, this resolves to the existing `app/lib/auth.js` module.

## 5. Data Flow

### Initial data

1. The root layout mounts `ClientDataProvider`.
2. The provider initializes three React state values from the `initial*` exports in `app/data/`.
3. Pages access and update those values through `useClients()` from `app/components/client-data-provider.js`.

`initialExtinguisherGroups` is generated from the initial site's `extinguisherGroups` counts. It assigns group types, capacities, quantities, locations, latest service fields, and due dates from deterministic sample arrays.

### Page behavior

- **Dashboard:** derives totals and maintenance summaries from the shared in-memory client, site, and group state. Total Clients is `clients.length` and Total Buildings is `sites.length`, so both include archived records. Total Extinguishers sums quantities across all groups, including archived groups. The archived counts appear as details on the first two cards. Maintenance summaries and urgent rows use groups joined to active clients and active sites; archived groups, archived or missing clients/sites, and mismatched client/site relationships are excluded. Urgent rows show groups that are overdue, due today, or upcoming within the configured window, sorted by nearest due date.
- **Clients:** filters and updates the context's client collection. New clients are initialized with zero sites; edits and archive/restore actions update in-memory records.
- **Sites / Buildings:** filters and updates sites. It also adjusts the associated client's stored `sites` count when a site is added or reassigned. Reassigning a site updates the `clientId` on its extinguisher groups.
- **Extinguisher Groups:** derives client/site associations by matching IDs, calculates status using maintenance helpers, and updates group data in context. Site `extinguisherGroups` counters are adjusted during some group operations. A partial service splits the unserviced quantity into another group with the original dates.
- **Reminders:** derives the list from active groups joined to active, related clients and sites. It calculates each group's due status at runtime. It does not create separate reminder records or send messages.
- **Settings:** edits technician profile and preferences in React Context. Preferences include the default phone country code, international-number allowance, Asia/Muscat timezone, date format, upcoming maintenance window, and WhatsApp message template. Related pages use the applicable preferences. The browser downloads JSON for the current application records or CSV for clients, sites, and extinguisher groups. These are local exports of current in-memory data, not database or cloud backups.

### Persistence boundary

All business data updates described above exist only in React memory. There is no local storage, database-backed repository, application API, or cross-device synchronization for these records. Summary counters stored on client and site mock records are updated separately from the underlying relationships, so consistency depends on every relevant UI operation maintaining them.

## 6. Authentication Architecture

### Implemented

`app/lib/auth.js` constructs a Better Auth instance with:

- the Better Auth Mongo adapter using the MongoDB client and database selected by environment variables; and
- email/password authentication enabled.

`app/api/auth/[...all]/route.js` adapts Better Auth to Next.js GET and POST handlers.

The configuration references these environment variable **names**: `MONGODB_URI`, `MONGODB_DB_NAME`, and `BETTER_AUTH_URL`. Values are intentionally not documented here.

### Incomplete

- There is no completed sign-in or sign-up flow in the current route tree.
- No current management page reads a session or requires authentication.
- No route middleware or application authorization policy is present in the inspected files.
- `app/lib/auth-client.js` constructs one client with `BETTER_AUTH_URL`, then calls `createAuthClient()` again to obtain `signIn`, `signUp`, and `useSession`. Those exports therefore come from a different client instance than `authClient`.

Therefore, Better Auth is **partially wired**, not a complete user-facing or access-controlled authentication system. The API route import resolves to `app/lib/auth.js`, but management routes remain unprotected. The app is described as a single-technician product, but no enforced single-user policy is visible in the current implementation.

## 7. Database Architecture

### Authentication persistence

`app/lib/auth.js` creates a `MongoClient` from `MONGODB_URI`, chooses `MONGODB_DB_NAME`, and passes the resulting database and client to `mongodbAdapter`. This is the repository's only configured MongoDB persistence path. It is intended for Better Auth data.

### Application data

No MongoDB collections, application schemas, domain repositories, or CRUD operations for clients, sites, extinguisher groups, or reminders are implemented in the tracked application code. Those records currently come from static JavaScript mock-data modules and are held in React Context. The presence of MongoDB dependencies does not mean FlameTrack business data is persisted.

Database connection success and the exact collections created by Better Auth have not been verified by this documentation task; no connection was made.

## 8. Important Utilities

### Maintenance dates: `app/lib/maintenance.js`

- `getMuscatToday()` formats the current date in the `Asia/Muscat` timezone as `YYYY-MM-DD`.
- `getDaysUntilDue()` compares date-only values using UTC day boundaries; a missing due date returns `null`.
- `isValidDateOnly()` checks strict calendar dates; invalid date strings are treated as unscheduled by due-date calculations.
- `getMaintenanceStatus()` maps dates to `Overdue`, `Due Today`, `Upcoming` (within the configured window), `Later`, or `Unscheduled`.
- `matchesReminderCategory()` applies the reminder page's date-range categories.
- `getReminderCounts()` computes overdue, today, within-7-day, and configured-window group counts.
- `formatMaintenanceDate()` formats a date for display, or returns “Not scheduled” for a missing value.

`isValidDateOnly()` enforces the exact `YYYY-MM-DD` shape and verifies the date is a real calendar day. Invalid date values produce no due-date calculation, so their maintenance status is `Unscheduled`; formatting shows `Invalid date` for a malformed non-empty value.

The server snapshot is a stable empty value (`null`), so prerendering does not capture a build-time date. After hydration, the client reads the current date in `Asia/Muscat`; the subscription refreshes that date every minute so date-based statuses update while a page remains open. This avoids evaluating a changing current date in the server snapshot and keeps client calculations on Muscat time.

### WhatsApp Click-to-Chat: `app/lib/whatsapp.js`

- `normalizeWhatsAppPhone()` strips non-digits, removes an initial `00`, prefixes `968` when a non-plus-prefixed local number has eight digits, and accepts digit strings of 8–15 digits that begin with a nonzero digit.
- `createWhatsAppLink()` returns `https://api.whatsapp.com/send?phone={international-digits}&text={URL-encoded-message}` or `null` for a rejected number.

Dashboard and Reminders use this shared utility for a user-opened WhatsApp draft. `createReminderMessage()` fills the saved template with client, building, extinguisher type, capacity, quantity, and formatted due-date values. The utility does not send a message and does not establish that the technician pressed Send.

## 9. Known Limitations

The following are **current limitations or audit findings**, not claims about planned implementation:

1. **No persistence for business data.** React Context state resets to mock data when the application reloads.
2. **Authentication is incomplete.** Better Auth configuration and a catch-all route exist, but sign-in UI and page/API access enforcement are absent. The auth client exports are created from separate instances.
3. **Relationship counts are denormalized.** Client site totals and site group totals are stored independently and updated by UI operations. They can become inaccurate if updates are missed.
4. **Project documentation is incomplete.** `README.md` remains the generic Next.js starter README.
5. **No automated test suite is configured.** `package.json` has `dev`, `build`, `start`, and `lint` scripts only; no test or formatting script is present.
6. **Styles and route files are dense.** Much of the styling is compressed into long lines in `app/globals.css`; management route files contain substantial page-specific UI and form logic.

Manual browser verification has been completed for desktop, tablet, and mobile layouts, CRUD operations, partial servicing, reminders, Settings, and the browser console. The repository still has no automated test suite.

## 10. Future Architecture Considerations

These items are **proposed for future development only**; none is implemented by this document:

- **Choose a persistence boundary.** If durable business records are required, define a domain data layer and server-side operations for clients, sites, and extinguisher groups. Keep reminders derived from group due dates unless product requirements call for separate records.
- **Define domain relationships and invariants.** Decide how client/site/group relationships, archive behavior, group splitting, and derived counts should be validated and persisted atomically.
- **Complete the authentication flow before using real client data.** Use one configured browser client, add a sign-in experience, and enforce sessions and authorization on protected routes and any future data endpoints.
- **Keep relationships and counters consistent.** Client site counts and site group counts remain denormalized fields; derive them from relationships or centralize their updates if the data model grows.
- **Add focused verification coverage.** Introduce tests for due-date boundaries, missing/invalid dates, partial service, archive relationships, persistence operations, and WhatsApp phone/link formatting when a test framework is selected.
- **Improve operational documentation.** Replace the starter README with project-specific setup, scripts, environment variable names, architecture boundaries, and verification instructions. Keep secret values out of source control and docs.
- **Refactor incrementally.** As functionality grows, consider extracting repeated form, modal, and list patterns and splitting the large global stylesheet into maintainable sections, while preserving the current visual system.

These considerations are not implementation commitments and should be reviewed against product needs before work begins.

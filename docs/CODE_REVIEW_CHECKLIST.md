# FlameTrack Code Review Checklist

Use this checklist to review an AI-generated change before accepting it. Mark each item **Yes**, **No**, or **N/A**. A **No** on a requirement, security, data-safety, or scope item usually needs to be fixed before approval. Optional improvements should be recorded as minor suggestions.

## 1. Before Reviewing

- [ ] I understand the task and its acceptance criteria.
- [ ] I checked `git status` before reviewing so pre-existing work is not mistaken for part of this change.
- [ ] I reviewed the complete diff, including untracked files that belong to the task.
- [ ] I know which files changed and why each change is needed.
- [ ] I checked that the change stays within the approved scope.

## 2. Correctness and Functionality

- [ ] The implementation meets each stated requirement and acceptance criterion.
- [ ] Important states are handled: loading, empty, success, and error states where they apply.
- [ ] Relevant edge cases are considered, including missing or invalid values and boundary dates where applicable.
- [ ] Related client, site, and extinguisher-group relationships remain valid after changes.
- [ ] The UI does not claim an action succeeded when it only opened a link or began an operation.

## 3. Code Quality and Maintainability

- [ ] The code is understandable to another developer and uses clear names.
- [ ] Components and functions have focused responsibilities and are reasonably organized.
- [ ] Existing shared components and helpers are reused where appropriate.
- [ ] There is no unnecessary duplication, abstraction, or complexity.
- [ ] The change avoids broad rewrites and unrelated cleanup.

## 4. Next.js and React Practices

- [ ] Server and Client Components are used appropriately for the feature.
- [ ] Hooks are called correctly, and effect or memo dependency arrays include the values they use.
- [ ] Route parameters, data loading, and rendering follow the installed Next.js conventions.
- [ ] I checked the relevant documentation shipped with the installed Next.js version for APIs or conventions involved in the change.
- [ ] Links, forms, and interactive controls use the existing App Router and React patterns where appropriate.

## 5. Data and Database Safety

- [ ] The change does not treat mock data or React Context as persistent storage.
- [ ] Server-side operations validate untrusted input; client-side validation is not treated as a security boundary.
- [ ] Database errors are handled without exposing internal details or sensitive data.
- [ ] Database work, if any, follows the approved data layer and uses the native MongoDB driver; it does not introduce Mongoose.
- [ ] Reminders remain derived from maintenance data unless the task explicitly changes that requirement.
- [ ] Existing archive behavior, partial servicing, and group relationships are preserved where relevant.

## 6. Authentication and Security

- [ ] Protected operations check authorization as well as authentication.
- [ ] New routes and data access do not assume that management pages are already protected.
- [ ] No secrets, environment variable values, or sensitive customer data appear in source, logs, fixtures, or documentation.
- [ ] Untrusted input is handled safely, including contact details, notes, and URLs.
- [ ] Access control is enforced on the server where protected data or operations are involved.

## 7. UI, Accessibility, and Responsiveness

- [ ] Layouts work at mobile and desktop widths without unintended horizontal scrolling.
- [ ] Forms have visible, programmatically associated labels and useful validation feedback.
- [ ] Interactive controls can be reached and used with a keyboard, with clear focus states.
- [ ] Status, errors, and success feedback are understandable and not conveyed by color alone.
- [ ] The change follows the existing FlameTrack visual and navigation conventions.

## 8. Testing and Verification

- [ ] Relevant existing automated tests were run.
- [ ] Appropriate tests were added using the project's existing test infrastructure, when available and useful.
- [ ] Relevant lint, build, or other checks were run when appropriate.
- [ ] Changed behavior was manually checked when automated coverage was unavailable or insufficient.
- [ ] Any checks that could not be completed, and the reason, are reported clearly.

## 9. Git and Change Safety

- [ ] The final diff contains only intended changes.
- [ ] There are no accidental file deletions, generated-file changes, or unrelated modifications.
- [ ] Pre-existing user changes have been preserved and distinguished from this work.
- [ ] No commit or push was made without explicit user authorization.

## 10. Final Review Decision

Select one:

- [ ] **Approved** — requirements are met; no blocking issues remain.
- [ ] **Approved with minor changes** — only optional or low-risk improvements remain; list them below.
- [ ] **Changes required** — one or more fixable issues block approval; list what must change.
- [ ] **Blocked — explain why** — review cannot continue because required information, access, or verification is unavailable.

## 11. Review Findings

List findings by severity. Mark each as blocking or optional so the author knows what must be fixed before approval.

### Critical issues — blocking

- [ ] [Describe the security, data-loss, or core-functionality issue and where it occurs]
- [ ] None found

### Important issues — usually blocking

- [ ] [Describe the requirement, correctness, accessibility, or regression issue and where it occurs]
- [ ] None found

### Minor suggestions — optional

- [ ] [Describe a non-blocking readability, consistency, or polish improvement]
- [ ] None found

### Unverified assumptions or limitations

- [ ] [Describe any assumption that could not be confirmed, or check “None”]
- [ ] None

### Reviewer summary

[Briefly explain the decision and the next action, if any.]

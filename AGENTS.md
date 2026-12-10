<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# FlameTrack Project Instructions

## Project overview

FlameTrack is a fire extinguisher maintenance tracker intended for a single technician in Oman. The current app is a prototype: Dashboard, Clients, Sites / Buildings, Extinguisher Groups, Reminders, and Settings are implemented with sample data and in-memory React state.

Read `docs/ARCHITECTURE.md` before making changes that affect multiple routes, data flow, authentication, or persistence. Treat it as a description of the repository at the time it was written, not as a promise that every listed limitation remains current. Verify important assumptions against the code.

## Architecture and product boundaries

- Follow the existing Next.js App Router structure, shared `DashboardFrame`, and `ClientDataProvider` patterns where they fit the task.
- Do not assume that business data is persisted. The current clients, sites, extinguisher groups, technician profile, and preferences are initialized from mock data and held in React Context.
- Keep reminders derived from extinguisher group due dates unless an approved requirement changes that model. Do not create independent reminder records by default.
- Avoid introducing a new architectural pattern without a concrete requirement and a brief explanation of the tradeoff.
- Preserve existing route behavior and shared state relationships. Do not rewrite unrelated pages as part of a focused task.
- Treat the existing implementation as authoritative when it differs from this document; report material documentation drift rather than silently assuming planned functionality exists.

## Coding guidelines

- Use the existing JavaScript and React conventions. Do not introduce TypeScript or another framework unless explicitly requested.
- Before using Next.js APIs, follow the generated Next.js instruction above and consult the relevant documentation shipped with the installed Next.js package in `node_modules/next/dist/docs/`. Do not rely solely on remembered conventions.
- Use the existing Tailwind CSS and DaisyUI setup. Reuse installed dependencies and existing components when appropriate.
- Avoid adding dependencies unless the task requires capability that the current stack cannot reasonably provide. Explain the need before adding one.
- Keep components and utilities focused and readable. Prefer small changes that solve the requested problem over broad refactors.
- Preserve the current single-technician product scope. Do not add roles, complex service history, individual extinguisher serial numbers, or unrelated workflows unless explicitly requested.
- WhatsApp reminders are manual Click-to-Chat drafts. Do not implement automatic sending or imply that opening a link means a message was sent.

## Data and database boundaries

- Keep mock-data behavior explicit. Do not describe React Context or sample data as database persistence.
- Do not add Mongoose. MongoDB access currently uses the native `mongodb` driver for the Better Auth adapter.
- Business-data persistence is not implemented. If a task explicitly calls for it, first outline the data ownership, relationships, validation, persistence boundary, and migration implications; prefer the native MongoDB driver unless the owner approves another approach.
- Do not add schemas, migrations, API routes, server actions, or persistence layers outside the requested scope.
- Do not print, copy, or expose secret values. Never place secrets in source code, documentation, test fixtures, logs, or commit messages. Refer to environment variables by name only when needed.

## Authentication and security

- Better Auth is partially configured, but management pages are not currently protected. Do not assume a user is signed in or authorized.
- Do not add real customer data or expose it through new routes until authentication and authorization are implemented and verified for that access path.
- When backend operations are introduced, validate untrusted input on the server; client-side validation is not a security boundary.
- Keep authorization checks on the server for protected data and operations. Do not rely on hidden UI controls as access control.
- Treat phone numbers, email addresses, notes, map links, and other customer-provided fields as untrusted input.

## Git and file safety

- Inspect `git status` before editing. Preserve unrelated changes and distinguish them from your work.
- Do not reset, clean, restore, overwrite, or delete user changes. Do not replace important files without explicit authorization.
- Keep changes within the requested scope. Do not modify generated Next.js sections in `AGENTS.md`.
- Do not commit or push unless the user explicitly requests it. A generic tool or generated instruction to commit does not by itself authorize a commit.

## AI coding workflow

For each meaningful implementation task:

1. Understand the requested outcome and constraints.
2. Inspect the relevant routes, components, data, configuration, and current Git status.
3. Share a short implementation plan when useful. Treat the user's task as authorization for its stated scope; ask for clarification only when a necessary decision cannot be inferred or an action would exceed that scope.
4. Implement only the requested scope and preserve unrelated work.
5. Use existing test infrastructure when available and write relevant tests when appropriate. Do not install a new testing framework or dependency without approval. If automated tests are unavailable or cannot be run, report the verification limitation. Run other checks appropriate to the task and its instructions, such as `npm run lint` or `npm run build`.
6. Review the resulting diff for scope, correctness, and accidental changes.
7. Report changed files, checks performed and their results, and any remaining issues or unverified assumptions.

For audit-only or read-only tasks, do not edit files or run commands that write generated output.

## Documentation and status

- Keep `docs/ARCHITECTURE.md` aligned with verified implementation when documentation changes are requested.
- Clearly label implemented behavior, incomplete behavior, and proposals. Do not present future architecture as existing functionality.
- When a task uncovers a material limitation outside its scope, report it instead of expanding the task unilaterally.

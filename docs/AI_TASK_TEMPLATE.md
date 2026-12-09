# FlameTrack AI Development Task

Use this template for a new FlameTrack task. Fill in the placeholders and choose exactly one task mode.

## 1. Task Title

[Short, specific task title]

## 2. Background and Context

- **Task mode:** [Read-only / Implementation]
- **Why this task is needed:** [Brief context]
- **Relevant current behavior:** [What the repository does today; verify against the code]
- **Reference documents or decisions:** [Links or file paths, if any]

## 3. Desired Outcome

[Describe the desired outcome]

## 4. Scope — What Should Be Changed

- [List the specific files, pages, behaviors, or findings in scope]
- [List any required interactions or edge cases]

## 5. Out of Scope — What Must Not Be Changed

- [List files, features, systems, or decisions that must remain untouched]
- [List related work that should be left for a separate task]

## 6. Existing Code and Files to Inspect

- [Relevant file or folder]
- [Relevant route, component, data module, configuration, or documentation]
- Read `AGENTS.md` and consult `docs/ARCHITECTURE.md` when relevant. Verify assumptions against the current implementation.

## 7. Requirements and Acceptance Criteria

- [Requirement or observable acceptance criterion]
- [Responsive, accessibility, data, security, or compatibility requirement, if relevant]
- [How incomplete behavior or errors should be handled]

## 8. Implementation Plan

[For implementation tasks, summarize the intended approach before editing. For read-only tasks, outline the inspection and reporting approach.]

## 9. Constraints and Safety Rules

### Mode A — Read-only

- Audit, investigate, explain, or review only.
- Do not modify, create, delete, or rename files.
- Do not install or uninstall dependencies.
- Do not commit or push.
- Report evidence, uncertainty, and any verification that was not performed.

### Mode B — Implementation

- Modify only the approved scope; do not expand the task into unrelated work.
- Inspect `git status` before editing and preserve unrelated user changes.
- Follow `AGENTS.md` and relevant repository conventions.
- Do not install dependencies, change architecture, or modify unrelated configuration unless the task explicitly authorizes it.
- Do not commit or push without explicit user authorization.

### Applies to both modes

- Do not assume proposed or future architecture is already implemented; inspect the current code.
- Do not expose secrets or environment variable values. Refer to variable names only when needed.
- Do not add real customer data, persistence, authentication behavior, or external integrations unless they are in scope and authorized.
- Preserve existing Next.js-generated sections in `AGENTS.md`.
- [Add any task-specific safety constraints]

## 10. Verification and Testing

- **Read-only mode:** [List read-only checks or evidence to inspect. Do not run checks that write files.]
- **Implementation mode:** [List appropriate lint, build, test, or manual verification steps.]
- Use existing test infrastructure when available and add relevant tests when appropriate. Do not install a new test framework or dependency without approval.
- If a check cannot be run, explain why and report the verification limitation.
- [Add task-specific acceptance checks]

## 11. Final Report Requirements

Report:

- [Files changed or inspected]
- [Implemented changes or findings]
- [Checks performed and their results]
- [Remaining issues, risks, assumptions, or verification limitations]

For read-only tasks, confirm that no files were changed. For implementation tasks, confirm the final change scope and Git status. Do not commit or push unless explicitly authorized.

# Initial technician bootstrap

Public email/password signup is disabled by the normal Better Auth instance. The signup-enabled instance is imported only by the local operator CLI and is not connected to an HTTP route.

## Staging target checks

The CLI accepts only the exact Atlas SRV hostname `cluster0.ivw10kl.mongodb.net`, which was read from the local staging URI without exposing its username, password, or options. The hostname is an exact code-controlled allowlist entry; substring and suffix matches are not used. The shared Atlas cluster contains separate databases, so the CLI also requires the resolved database name to be exactly `flametrack_staging`. The production database name `flame-track` is rejected. The URI and credentials are never printed.

The host check runs before importing the shared MongoDB module or connecting. The selected `Db.databaseName` is checked before and after connection. A hostname mismatch or database-name mismatch aborts before any bootstrap write.

## Create the initial account

Run `npm run bootstrap:technician` from the repository in an interactive terminal. The CLI confirms the staging target, verifies Better Auth's unique email index, confirms the auth collections contain no records, then atomically claims the fixed `bootstrapControl` `_id` `flametrack-initial-technician-v1`.

Enter the technician name and email at the prompts. Password entry disables terminal echo. Passwords are not accepted as command-line arguments or environment inputs. The CLI calls Better Auth's supported server-side `auth.api.signUpEmail` API with auto sign-in disabled, verifies exactly one matching user and one credential account, then marks the attempt completed.

## Bootstrap state machine

Every attempt receives a unique attempt ID. State transitions use MongoDB compare-and-set updates on the fixed control `_id`, current status, and attempt ID, with majority write acknowledgement:

```text
absent ──atomic insert──> claimed ──atomic signup gate──> signup_started ──verified──> completed
                            │
                            └──operator recovery CAS──> invalidated ──new atomic claim──> claimed
```

The process must own the `claimed` state and successfully transition it to `signup_started` immediately before it calls Better Auth. If recovery invalidates the claim first, the old attempt's gate fails. If the gate wins first, recovery cannot invalidate that state and will refuse to rearm it. No timeout releases a claim.

## Recovery

Run `npm run bootstrap:technician -- --recover` from the same local staging setup.

- **No control document:** nothing is recovered. A normal bootstrap can make the first claim, provided auth records are absent.
- **`claimed`:** with no auth records, recovery asks for the exact text `INVALIDATE`. It atomically changes only that matching attempt to `invalidated`. A stale process then cannot pass its signup gate. If auth records exist or the compare-and-set loses a race, recovery stops without authorizing a retry.
- **`invalidated`:** if auth records remain absent, the old attempt is fenced and a new CLI invocation may claim the control. If auth records exist, recovery refuses and requires manual investigation.
- **`signup_started`:** recovery never rearms it, even when auth collections look empty. The Better Auth call might still be in flight or might have failed after a partial write. If exactly one matching user and credential account exist with no session or verification records, recovery may verify that account and mark the attempt complete. Any absent, partial, multiple, or mismatched state requires manual investigation. A timeout or empty collection read cannot prove that an earlier process or server-side operation has stopped.
- **`completed`:** it is terminal. Recovery reports success only when the single account matches the stored attempt proof and the expected auth record counts; otherwise it stops for manual investigation.
- **Legacy `in_progress` or any unknown state:** automatically unrecoverable. This can include records written by an earlier CLI version. Recovery never converts it to a retryable state; inspect the control record and all auth data manually.

Manual investigation must establish the state of the local CLI, pending MongoDB operations, and all Better Auth records before any separately authorized corrective action. The automated tool never deletes or overwrites users, accounts, sessions, verification records, or the control document. Do not manually edit or remove the control document as a routine retry mechanism.

`bootstrapControl` must already exist. The CLI and safety test do not create or drop it. The safety test uses unique temporary control IDs and removes only those IDs when finished.

Run the staging-only fencing and target checks with `npm run test:bootstrap-safety`. It verifies target rejection before a connector is invoked, races atomic claims and signup gates using temporary `bootstrapControl` records, checks that `signup_started` cannot be invalidated even with empty auth collections, verifies the auth-record counts remain unchanged, and removes its temporary records.

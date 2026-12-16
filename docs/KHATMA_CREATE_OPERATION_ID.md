# Creation operation identity (Phase 36 — database slice)

`khatma_create_once` is a new service-only RPC, intended for the existing Lovable Cloud database and gateway. It does not change existing clients or switch on the feature.

- The caller supplies a random UUID per intended creation. The key is scoped to the capability token, not publicly readable.
- Identical normalized payload and key return the same request for its entire active lifetime, even at the active-request quota.
- A different key permits a distinct intentional request with identical content, subject to the same quota.
- Reusing a key with changed content is rejected. The prior request is not altered.
- The operation key is stored only on the request row and removed by existing expiry deletion. Once a row is physically deleted the key is forgotten, so clients must not retry a stale operation after its maximum 168-hour life.
- Legacy `khatma_create` continues its existing bounded 60-second replay behavior. Both RPCs share the per-token lock and the three-active-request limit.
- The new RPC is not available to anon or authenticated roles; the existing lockdown deployment script grants execute to service_role after migrations. No production migrations are applied here.

## Remaining integration

Before using it, deploy and verify the migration and gateway grants in the approved Lovable environment. Extend gateway request validation to accept an optional operation UUID for creation (legacy clients remain compatible), route explicit UUIDs to the service RPC, and expose only allowlisted safe errors. Generate the UUID before submission and retain it locally for the intended operation across uncertain responses/reloads; remove it only on confirmed success or explicit cancellation. Do not retain raw names/reasons unnecessarily. Handle operation payload mismatch, local storage failure, and stale keys explicitly. Database CI includes concurrent same-key creation, distinct keys, quota and lockdown tests; verify lost responses, native devices and expiry end-to-end after gateway/client integration. No production activation before acceptance checks.

# Creation operation identity (Phase 36)

`khatma_create_once` is a service-only RPC for the existing Lovable Cloud database and gateway. Existing clients sending no operation ID still use `khatma_create`.

## Contract

- The gateway accepts optional `p_operation_id` on **create only**, validates it as a UUID and maps it internally to `khatma_create_once`. The service RPC is not a public gateway route. Errors are allowlisted; no SQL details are returned.
- A fresh random UUID represents one intentional creation; identical normalized payload and key return the same request for its active lifetime. Different keys permit distinct requests with identical content, subject to the same quota. Reusing a key with changed content is rejected.
- The key is private, scoped to the capability token and stored only on the request row. Existing expiry deletion removes it. Legacy requests use bounded 60-second deduplication. Both RPCs share the per-token lock and three-active-request quota.
- The updated client commits a pending ID and a SHA-256 fingerprint in IndexedDB before dispatch; raw name, reason and token are not stored in the pending record. It reuses the key for matching normalized data, including after reload. The user must re-enter the draft after reload. Read/compare/write is serialized by IndexedDB across tabs.
- Uncertain or malformed responses retain the pending ID. Confirmed UUID responses clear only their own pending record. An already-rendered Resume action is tied to its displayed ID; if another tab cleared or replaced it, no new request is sent. Storage failure blocks new submission; there is no unkeyed fallback. Explicit cancellation warns that a request may already exist and does not delete a server record.
- Client retries stop after 167 hours (one hour before the maximum server lifetime) or when the clock moves backwards relative to the last attempt. Stale/corrupt records require explicit cancellation after reviewing the list. The server clock is authoritative; offline wall-clock manipulation or clearing site data cannot be fully detected. Separate devices with distinct capability tokens do not share pending identity.

## Release order

1. Use the existing Lovable Cloud project (approved isolated test context within the current environment; do not create a separate live database).
2. Apply and verify the migration, legacy gateway and rate limiter. Test legacy traffic via the gateway first.
3. Apply `supabase/deployment/khatma-gateway-lockdown.sql` after legacy gateway verification. Confirm `service_role` can execute both creation RPCs and anon/authenticated cannot.
4. Test keyed creates/retries, payload mismatch, loss of response, expiry, quota, and legacy requests with the updated gateway while the new client is not yet publicly enabled.
5. Release the updated client after gateway and database integration is verified; keep `VITE_KHATMA_GATEWAY_URL` unset for unreleased deployments. If gateway is unavailable or outdated, keyed requests fail closed rather than falling back to legacy creation.

CI covers isolated database concurrency and ACL checks, gateway compatibility/error paths, normalized payload, retry identity, stale keys, cancellation and storage errors via test doubles. Actual browser/native IndexedDB and production gateway/Lovable verification remain release acceptance steps.

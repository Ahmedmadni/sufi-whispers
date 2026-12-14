# Collective khatma production release

Do not enable the feature until all pending gateway, client, UI and boundary changes are merged and verified.

## Staging
1. Provision a dedicated Supabase staging project. Apply migrations in order; verify pg_cron jobs for expiry and limiter cleanup.
2. Apply supabase/deployment/khatma-gateway-limit-grant.sql. Keep service role credentials exclusively in server runtime bindings.
3. Configure KHATMA_SERVER_URL, KHATMA_SERVICE_KEY, KHATMA_IDENTITY_SECRET and KHATMA_INGRESS_SECRET (independent random secrets, at least 32 characters). Never expose these in VITE variables.
4. Configure a trusted reverse proxy to strip incoming x-khatma-verified-identity and x-khatma-ingress-secret headers, inject verified identity and secret, and prevent direct origin bypass. Do not log secrets, tokens or request bodies. Configure explicit CORS origins for supported native clients and handle OPTIONS at the proxy.
5. Configure VITE_KHATMA_GATEWAY_URL to the HTTPS /api/khatma base. No direct database fallback.
6. Test staging with two devices: create with three parts, share link, race for a part, complete, comment, report, hide comment, check expiry and deletion. Verify exact juz boundaries using scripts/verify-khatma-boundaries.ts and integrate results into UI before release.
7. Apply supabase/deployment/khatma-gateway-lockdown.sql only after gateway is operational. Verify direct anonymous/authenticated RPC calls fail and gateway still succeeds.
8. Verify limiter denial, upstream failure, spoofed ingress, CORS and mobile/desktop builds. Fixed-window quota allows boundary bursts; assess per-operation quotas and global abuse limits before public launch.

## Production
Repeat verified staging configuration with separate secrets and database. Confirm backup retention policy and disclosure: active records expire after 168 hours, cron physically deletes shortly afterward; backups may retain records according to provider policy. Do not promise immediate backup erasure.
Record deployment evidence and actual device results. Enable the client only after approval of these checks.

## Rollback
Disable client feature configuration and block gateway traffic at proxy. Keep expiry cron running. Do not restore public RPC access as a fallback. Rotate compromised secrets and investigate without retaining participant content unnecessarily.

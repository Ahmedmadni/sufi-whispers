# Visit, Qibla and Adhan — 2026-12-01

Phase 1: shared visit/Qibla page, five source-linked Egyptian entries, aliases, governorate filter, external Maps directions/search, opt-in native location and manual fallback. Maps uses named destinations rather than unverified coordinates. No local storage of coordinates. Android package audit permits foreground location only.

Qibla uses a great-circle initial bearing and experimental browser absolute-orientation events. Verify real Android phones/tablets in portrait/landscape; native true-north sensor and declination correction remain release acceptance work. Static bearing remains available. No claim of completed physical testing.

Phase 2: expand directory with official sources, verified coordinates and Google Place IDs; rank by distance locally. Native Android sensor with accuracy, display rotation and magnetic declination. No unverified worldwide directory or burial claims.

Phase 3: prayer times with Egypt/Saudi calculation presets, timezone/daylight handling and daily recalculation; optional per-prayer scheduling, voice selection/preview, bundled licensed recordings and distinct native notification channels. Inexact reminder policy remains unchanged until explicit review. Full adhan playback in background/lock-screen, OS notification permission, battery management, cancellation, reboot and timezone changes require device verification. Do not publish a signed release before these gates.

Phase 2 implementation: custom Android compass installed during reproducible Capacitor generation, using absolute rotation vector (geomagnetic fallback), screen rotation remapping, GeomagneticField declination, level and accuracy gates, session-scoped reads and pause/resume cleanup. No relative/game rotation vector accepted. Physical testing on real devices still required. Web falls back to browser events.

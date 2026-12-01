# Visit, Qibla and Adhan — 2026-12-01

Phase 1: shared visit/Qibla page, five source-linked Egyptian entries, aliases, governorate filter, external Maps directions/search, opt-in native location and manual fallback. Maps uses named destinations rather than unverified coordinates. No local storage of coordinates. Android package audit permits foreground location only.

Qibla uses a great-circle initial bearing and experimental browser absolute-orientation events. Verify real Android phones/tablets in portrait/landscape; native true-north sensor and declination correction remain release acceptance work. Static bearing remains available. No claim of completed physical testing.

Phase 2: expand directory with official sources, verified coordinates and Google Place IDs; rank by distance locally. Native Android sensor with accuracy, display rotation and magnetic declination. No unverified worldwide directory or burial claims.

Phase 3: prayer times with Egypt/Saudi calculation presets, timezone/daylight handling and daily recalculation; optional per-prayer scheduling, voice selection/preview, bundled licensed recordings and distinct native notification channels. Inexact reminder policy remains unchanged until explicit review. Full adhan playback in background/lock-screen, OS notification permission, battery management, cancellation, reboot and timezone changes require device verification. Do not publish a signed release before these gates.

Phase 2 implementation: custom Android compass installed during reproducible Capacitor generation, using absolute rotation vector (geomagnetic fallback), screen rotation remapping, GeomagneticField declination, level and accuracy gates, session-scoped reads and pause/resume cleanup. No relative/game rotation vector accepted. Physical testing on real devices still required. Web falls back to browser events.

Phase 3a: approximate local solar engine (NOAA fractional-year model; https://gml.noaa.gov/grad/solcalc/solareqns.PDF), method presets based on https://aladhan.com/calculation-methods (Egypt 19.5/17.5, Umm al-Qura 18.5 and 90/120 manually selected, MWL 18/17), IANA civil dates/time zones, two Asr shadow factors, unavailable polar events are not invented. Android opt-in seven-day one-shot inexact notification plan uses reserved IDs 41000–41034 and default notification sound; does not modify Wird IDs. Explicit re-schedule required on travel, method change or expiry. No audio files, exact alarms or background full playback in this phase. Official timetable comparisons and real-device delivery remain acceptance gates.

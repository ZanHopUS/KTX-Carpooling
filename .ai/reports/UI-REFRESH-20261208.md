# UI refresh — 2026-12-08

User request: modernize the whole website and professionalize avatars while retaining the blue/white style.

- Rebuilt the public homepage with a responsive photo hero, clear calls to action, benefit cards and onboarding steps. Preserved the existing brand and campus image.
- Added a shared authentication layout, refined the login form and recovery links.
- Rebuilt signed-in navigation with active-page indicators, mobile navigation and a compact footer; removed the redundant profile lookup from the layout.
- Updated dashboard, profile, search cards, driver/passenger identity, chat header and administration navigation. Shared PageShell/Card/Empty and form/button styles carry the design through history, notifications, verification, vehicles, reports, help and privacy.
- Added deterministic name-based avatars with four restrained palettes and accessible names. No third-party portrait service or invented user photos.
- Added reduced-motion support and maintained labels, focus visibility and existing form actions.

Validation:
- ESLint and TypeScript passed.
- Unit/PostgreSQL tests: 53/53 passed.
- Local Supabase browser UAT: 3/3 passed (Realtime chat, complete booking journey, recovery via local Mailpit). Production SMTP remains deferred by the user's earlier decision.
- Production build: 34 routes generated successfully.
- Desktop/mobile public browser checks: 30/30 passed.
- Visual review: homepage, authentication, dashboard, profile, trip search, requests, history, notifications and administration. All sampled signed-in pages fit desktop 1440px and mobile 390px without horizontal overflow.
- Private local review screenshots: .backups/ui-review/ (not committed or deployed).

No database migrations or production data changes are needed for this update. Existing MVP operational acceptance items remain open as documented in TASK-009.


Release evidence:
- Code commit: 8ea91a59aafbfe7789e2b02749cf19e6ed8b7cb6.
- Production deployment: dpl_2Fw2i3wiuki7RecjBQVp2Ad3F9Ha (READY, promoted).
- Public domain: https://ktxcarpooling.vercel.app/.
- Public smoke: /api/health HTTP 200 with the exact code SHA; homepage and login HTTP 200 with the new landing/auth layout markers.
- Draft review: https://github.com/ZanHopUS/KTX-Carpooling/pull/3.

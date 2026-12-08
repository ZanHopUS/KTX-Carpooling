# Website audit and fixes — 2026-12-09

Request: improve the complete website, check it and fix the issues found. Preserve the blue/white design, existing Supabase data and the decision to defer production SMTP.

## Confirmed findings and corrections

1. **Profile/form input was erased after a validation error.** The baseline browser test reproduced the full name reverting to the original value. Shared ActionForm now dispatches within a transition without React's automatic reset, retains values/files on error, catches network failures and offers retry. Fields wait for hydration and show the pending state. Framework redirects still propagate. Optional explicit reset on success is supported.
2. **Verification allowed an incompatible dorm/building pair.** The baseline browser test changed to KHU_A while B1 remained selected. DormFields now offers only the current area's buildings and chooses a valid default when the area changes. Server validation remains authoritative.
3. **Registration mixed school names, location UUIDs and dorm locations.** Registration options now use canonical school codes; the selected label remains readable. Dynamic universities from configured routes are included; static canonical options remain available if the optional catalog cannot load. Registration checks name, phone and area/building pair server-side. Labels, autocomplete, hydration guard and password-toggle accessibility were completed.
4. **Search parsing matched school substrings and trusted arbitrary model fields.** Whole school codes are checked against the active route catalog, including aliases. AI values are validated by type, calendar date, 24-hour time, known buildings and school codes. The local parser supports general half-hour times and explicit dates. A recognized dorm building updates the selected area. Both AI endpoints return HTTP 400 for malformed/blank input.
5. **History offered chat to rejected passengers after another passenger was accepted.** Chat links and the passenger label now require actual trip participation. Signed-in trip details retain the active search navigation indicator.
6. **Requests defaulted to the driver view for users who had only sent requests.** The appropriate initial tab is now selected, buttons expose pressed state and mobile wrapping is improved. Received requests are filtered by an inner join and both lists are bounded to 100 recent items. The light theme no longer contains a request heading override that turns text white when the device prefers dark mode.
7. **Signup email summary could exceed a narrow screen.** The email panel wraps long addresses and the signup flow is checked at 320px.

## Validation

- Baseline: lint/typecheck and 53 existing unit/database tests passed; new regressions reproduced erased profile input and mismatched dorm/building.
- Corrected source: lint/typecheck passed; 56 unit/database tests passed; 7 real local service integration tests passed.
- Browser regressions cover error/retry input preservation, dependent dorm fields, light theme on a dark-preference device, 320px signed-in pages, natural-language filter filling, malformed API input, rejected/accepted passenger history, active trip navigation and complete student signup with a real local email callback.
- Existing browser journeys still exercise private upload, admin approval, vehicles, create/search/request/accept/complete/rating, authenticated WebSocket chat and local password recovery.
- Final build/public E2E, final service browser run and release evidence: recorded after collection below.

No new schema changes, production fixture rows, SMTP configuration changes or elevated privileges are required. Browser identities, mail and credentials are isolated to the guarded local Supabase stack. The separate user-requested production demo account is preserved.

Operational acceptance still open from TASK-009: owner admin access, production backup/restore, hosted preview DB isolation, a real student pilot and merging main. Local service UAT is not evidence that those production operational items are complete.

Final validation collected:
- ESLint and TypeScript: passed.
- Unit/PostgreSQL: 56/56 passed.
- Real local service integration: 7/7 passed.
- Production-mode build: 34 routes generated; public checks run with the same placeholder backend configuration as CI, including catalog failure fallback.
- Public desktop/mobile E2E: 30/30 passed.
- Final complete local browser run: 7/7 passed (4 new regression journeys plus existing chat, complete MVP and recovery journeys).
- Total: 100 distinct automated checks passed. Initial failing regression runs were retained only as local diagnostics and were fixed before release.
- Visual review: verification, requests and vehicles inspected at 1440px/320px with dark device preference; no horizontal overflow. Private screenshots are under `.backups/audit-review-20261209/` and are excluded from Git/Vercel.

Release and independent checks:
- Code commit: 397fb83048587ac4f8db909124d510596e8e144a.
- Vercel production: dpl_ELJGJ7n6UrACR3gZPC9ToVyiCk9H, READY and promoted to https://ktxcarpooling.vercel.app/.
- Public smoke: health HTTP 200 with the exact source commit; /, /login, /register, /help and /privacy HTTP 200. The new registration field identifiers are present in public HTML.
- GitHub Actions verify job: success on push run 48117332399 for this SHA. Service UAT job: success on PR run 48117348719 for this same SHA (integration, browser flows and restore included). These are independent executions of the same code; the remaining duplicate jobs were still running when this evidence was recorded.
- Local restore rehearsal passed, matching 18 routes, 11 locations, 15 functions and 21 policies; no Auth users, profiles, trips or Storage objects remained after local UAT. This is not a production backup.
- Draft PR remains https://github.com/ZanHopUS/KTX-Carpooling/pull/3; main is not merged.

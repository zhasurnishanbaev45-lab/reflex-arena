# 3.1 audit and migration plan

Clean candidate 4f532cb on development/3.0, checkpoint/3.0-before-3.1. On 27 December 2026 the baseline passed lint, strict type checking, 47 unit tests, production build and 26 Playwright cases each in Chrome, Firefox and WebKit. Browser runs regenerated the home captures. The original committed images were preserved.

Inspection confirmed sender controls reach the ranked input filter, seat release forgets attempts, finalist count blocks completion, aliases double as identifiers, registration closes early, PIN settings store plain text, active seeds reach both QR paths, failed writes lack recovery and root URLs break nested hosting.

Plan schema 2 in a single IndexedDB version upgrade. Reconstruct legacy rosters and existing results with the reducer, preserve event IDs and outstanding reservations, infer no missing DNFs. Abort the entire upgrade on invalid input. Journal subsequent actions alongside the projection and replay on backup import. Assign stable event-local participant IDs by registration order. Keep heat storage and v2 scoring independent. Stage generated results outside the score transaction for retry. Treat the start transaction as first competitive exposure.

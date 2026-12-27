# Reflex Arena 3.3 RC verification

27 December 2026 · local macOS · Node 26.15.0 · npm 11.21.3 · implementation 99ec73b

**Automated release gates passed. Physical booth acceptance remains open.** No human playtest, event deployment or independent certification.

## Baseline and corrections

Clean 3.2 commit 06d0dbe was preserved in a source archive and checkpoint/3.2-before-3.3. Lint, strict TypeScript, 63 unit tests, production build and the original 11,000-session lab passed. The sandbox initially denied the preview port. With local preview access the 3.2 Chrome run had 39 passes, one failure, zero skips. Mouse sender → opposite touch input timed out waiting for Hit the rings. It passed on the release build. This observation alone does not establish the original cause.

Early 3.3 short-game tests stalled behind React's deferred fallback under a frozen clock. Loading the short player directly fixed that path. Approval collapsed the review list prematurely. Keeping the panel open restored access to reversal. A stale release request now checks the seat ID. The first full split-build runs exposed a launch race. The decorative canvas could still be visible when tests expected a mounted standard game. That intermediate build had 43/48 Chrome, 38/44 Firefox and 43/44 WebKit passes. Failures included missing countdown playback, missed blur, clock-driven interactions and a Firefox worker timeout under concurrent load. Loading Phaser during registration, gating launch and mounting synchronously resolved the reproducible launch problem. No original assertion was removed. An isolated nested rehearsal initially omitted tsconfig.json. Restoring the configuration fixed that build.

## Final results

| Gate | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Unit tests | 83 | 0 | 0 |
| Original seeded balance lab | 1 | 0 | 0 |
| Community seeded lab | 1 | 0 | 0 |
| Chrome root, including optional rehearsals | 50 | 0 | 0 |
| Playwright Firefox root | 46 | 0 | 0 |
| Playwright WebKit root | 46 | 0 | 0 |
| Chrome nested path | 7 | 0 | 0 |

Each engine count includes one additional supervised review test run separately against the same assets after suite launch. The other full runs contained 49, 45 and 45 respectively. Browser totals overlap by scenario. The nested run covers community, review, paths and QR. Optional Chrome-only rehearsals include evidence, a standard wall-clock run, two Express runs in one case and accelerated endurance. No repeated attempts counted. The release used installed Chrome and Playwright engines with isolated contexts and preview ports. The final root assets matched the tested build byte for byte. The worker cache ID is generated afresh per build.

Lint, strict type checking, both production builds, git diff whitespace checks and npm ls passed. Registry access initially failed under sandbox DNS restrictions. An authorized npm audit reported zero known vulnerabilities at check time. A local filename and pattern scan checked common credential formats, private keys and home paths. The only preliminary matches were substrings in Space Grotesk font filenames. This was a heuristic scan. Vite still warned about the deferred chunk and ignored two Lucide client directives.

## Browser and migration evidence

- The 3.2 production fixture was supplied through BASELINE_DIR. The fixture test originally printed a hard-coded 2.2 label, corrected in source. An old controlled client kept its worker until closed, then the new version reloaded offline with matching stored state, ghost, audio and fonts. Schema-1 rollback and retry, dated heats, V2 and V3, older tournament restore and reserved attempts passed. Existing balance reports stayed unchanged.
- Separate browser contexts created and restored private archives. Offline TV refresh, closure and rejoin, three players, both thresholds, persistent victory, PNG, new event isolation, competing starts, interrupted release, injected IDB failure, staged retry after reload, forged backup refusal, pending, double approval, rejection and reversal were exercised. The offline battle test collected console errors and page exceptions on player, desk and TV and observed none. This instrumentation is scoped to that case.
- The provisional qualification test blocked advancement, rejected a flagged qualifier, approved another and retained the decision after reload. Unit fixtures exercised pending final confirmation and rejection. Existing tournament, DNF, attempts, no-show, operator PIN, profile, adaptive, ghost, challenge, audio and QR cases were retained.
- The entry script changed from 1,563.79 kB (450.72 gzip) to 372.65 kB (124.20 gzip), with a separate 1,217.75 kB standard game chunk (336.18 gzip). Both are cached. The initial script is smaller while combined JS increased. No measured FPS or load-time improvement is claimed.

## Booth endurance

Two automatic real-clock Express starts took 51.460 and 51.600 seconds to result. Opening the app through first result took 52.601 seconds. The second result appeared 104.307 seconds after initial opening. Automated Next player to available start control took 76 and 114 ms. Each run included two simulated hits. The full standard offline rehearsal took 99.309 seconds from countdown click. These timings exclude physical visitor changeover and discretionary review.

The offline accelerated Chrome test completed 100 of 100 turns and saved 100 positive rows with 100 unique IDs, no duplicate credits, no page exceptions and 39,820 HP remaining from 50,000. The exported journal replayed successfully and HP agreed with credited damage. The test uses two correct shield hits per turn and virtual clock jumps. IDs vary between executions. Automated handoff min/mean/max was 27/39.51/164 ms. No canvas remained at sampled handoffs. Standard mode separately ran 20 resets with one active canvas per run.

| Handoff | JS listeners | DOM nodes | JS heap after requested GC, bytes |
|---:|---:|---:|---:|
|1|184|101|3674640|
|25|185|101|4420556|
|50|184|98|4644584|
|75|185|101|4829336|
|100|185|101|5042612|

Heap increased as the event grew. Five Chrome samples cannot exclude leaks or establish long-session stability. The browser count includes framework listeners. Real staff throughput needs a physical rehearsal.

## Render review

[Before](screens/33/before.png) · [Home](home-1440.png) · [Phone](home-390.png) · [Join](screens/33/join390.png) · [Portrait](screens/33/combat390.png) · [Landscape](screens/33/combat844.png) · [Desktop](screens/33/combat1440.png) · [720p](screens/33/live1280.png) · [1080p](screens/33/live1920.png) · [Victory](screens/33/victory1920.png)

Rendered screenshots and width checks covered 390 × 844, 844 × 390, 1280 × 720, 1440 × 900 and 1920 × 1080. The phone menu was regrouped into two columns. Node numbers, diamond, match symbols and lock text complement color. CSS retains visible focus, contrast and reduced-motion paths. No physical TV distance check, screen reader audit, native mobile test or formal contrast certification. See [physical acceptance](BOOTH-OPERATIONS.md).

## Reproduce

Use a disposable profile. Install dependencies and supported engines first. To test the exact upgrade supply the earlier production dist path in BASELINE_DIR. Without a fixture the existing test can simulate consecutive builds.

```sh
npm ci
npx playwright install firefox webkit
npm run lint
npm run typecheck
npm run test
npm run simulate:balance
npm run simulate:community
npm run build
CORE_SHOTS=1 EVIDENCE=1 REALTIME=1 ENDURANCE=1 npm run test:e2e
FIREFOX=1 npm run test:e2e
WEBKIT=1 npm run test:e2e
npm ls --all
npm audit --audit-level=high
ARENA_BASE=/reflex-arena/ npm run build
ARENA_BASE=/reflex-arena/ npm run test:e2e -- paths.spec.ts qr.spec.ts community.spec.ts review.spec.ts
npm run build
```

For endurance alone run `npm run test:endurance` after the root build. Screenshot cases update docs. Keep a separate checkout for reproductions. [Simulation](COMMUNITY-BALANCE.md) · [IDE record](jetbrains-workflow.md) · [Internal rubric](JUDGE-REVIEW-3.3.md)

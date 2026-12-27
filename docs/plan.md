# 3.0 audit and architecture plan

The 2.2 starting point is commit 252ed74. The local checkpoint is checkpoint/2.2-before-3.0. Work stays on development/3.0.

## Findings

- The three-round engine already resolves skipped deadlines and supplies 90 samples. The scoring version belongs in every competitive scope. Keep rules v2, the input filters, geometry, existing heats and point formula unchanged.
- A heat is just a seed. A sorted list of attempts cannot enforce a roster, lock a bracket or reserve a station. The existing runs database accepts array imports, which must never decide a championship.
- The spectator currently knows about finishes only. A storage notification for every frame would trigger expensive re-reads. Use a separate ephemeral match channel with a freshness bound and a late-join request.
- The current ghost selector assumes local results. A portable challenge needs a bounded codec, explicit unranked routing, corruption detection and a file option when a shared URL cannot work.
- The report plots only three scores. The downloadable image has a tested 1500-pixel width. Keep that export while adding the requested formats and documented telemetry.
- Immediate worker activation can mix builds in open windows. Stage later updates until the previous clients close. Keep the old runs schema intact. Preferences and backup handling need defensive validation.
- The current audio pack is local and separated from scoring. Retain it. Avoid a new backend, analytics SDK or framework.

## Delivery sequence

1. Audit assets, workflows, automated tests and documentation. Verify the baseline.
2. Store tournament aggregates in a separate IndexedDB database. Serialize transitions and validate saved results inside the transaction. Add a silent, live spectator view.
3. Encode challenges locally and isolate friend races from both kinds of official play.
4. Derive profile, history, playstyle and PNG formats from existing stats.
5. Add hands-on onboarding, restrained feedback, accessible settings and optional aggregate playtest counters.
6. Harden offline updates and persistence, including upgrade and failure paths.
7. Exercise the real production build, capture screens, update operator and competition guides and record limitations.

Each stage receives focused tests and a local commit. No deployment, merge or release is authorized.

## Reproduced baseline

On 252ed74, npm run lint, npm run typecheck, npm run test (35/35), npm run build and REALTIME=1 npm run test:e2e (20/20 Chrome) passed. The offline rehearsal measured 99.197 s. The suite refreshes home screenshots. A local copy of the built 2.2 bundle is retained for migration testing.

# Reflex Arena 2.1 verification

26 December 2026 · macOS · Node 26.15.0 · production preview on localhost port 4173

| Command | Observed result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run test` | 31/31 passed, including 300 deterministic engine sessions |
| `npm run build` | Passed TypeScript, Vite and offline cache generation |
| `npm run test:e2e` | 12/12 Chrome tests passed on the final run |
| `WEBKIT=1 npm run test:e2e -- --grep "scaled corner" --output=test-results/webkit` | Both mouse and touch regressions passed |
| `REALTIME=1 npm run test:e2e -- realtime.spec.ts --output=test-results/rehearsal` | Chrome offline rehearsal passed in 99.803 seconds from countdown to saved rank |

The project initially contained 19 unit tests and 10 default browser tests. These counts describe the checked-out suites. The independent audit used different counts. The real-time test runs separately with no gameplay inputs or simulated clock.

## What passed

- Signal Rush ring input, Pattern Recall sequence entry and Decision Storm selection. Nine engine tests cover visible boundaries, distractors and outside clicks. Browser tests exercise a scaled square corner and nearby empty space, feedback symbols, animation expiry, reduced motion and phone landscape layout.
- Offline reload, [Ghost Rival on a phone viewport](ghost-phone-2.1.png), record announcement, [PNG download](card-2.1.png), restart, pause, practice and interruption. The reset test checked 20 starts for duplicate canvases.
- Eleven offline finishes produced [ten distinct spectator places](standings-2.1.png). A lower repeat using different capitalization retained the player's best rank, appeared in recent finishes and remained in the full backup. Both Competition and Today showed ten players.
- Named heat changes, seed rotation, returning to saved settings and mixed v1/v2 backup restoration. The archived row survived re-export without entering the active board. Tests used isolated browser storage and synthetic aliases.

Vite warned about ignored Lucide client directives and a JavaScript chunk over 500 kB. WebKit coverage was limited to the two new pointer tests. Touch used browser emulation. Physical event hardware and volunteer testing remain unverified.

[Development record](jetbrains-workflow.md) · [Previous 2.0 report](testing-report-2.0.md)

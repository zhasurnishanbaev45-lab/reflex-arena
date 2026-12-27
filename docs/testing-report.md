# Reflex Arena 2.2 verification

26 December 2026 · macOS · production preview on localhost port 4173

| Command | Observed result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm run test` | 35/35 Vitest tests passed, including 300 deterministic sessions |
| `npm run build` | Passed, including service worker generation |
| `npm run test:e2e` | 19/19 Chrome tests passed |
| `WEBKIT=1 npm run test:e2e -- audio.spec.ts --output=test-results/webkit-audio` | 7/7 WebKit audio tests passed |
| `REALTIME=1 npm run test:e2e -- realtime.spec.ts --output=test-results/rehearsal` | Offline Chrome rehearsal passed in 99.69 seconds from countdown to saved rank |

The rehearsal used the real clock without gameplay inputs. The full Chrome suite also exercised all three challenges, Ghost Rival, separate tournament heats, player and spectator rankings, backups, PNG export and 20 resets.

## Audio evidence

- Source and production copies matched all eight original recordings byte for byte. The worker listed every file. Chrome and WebKit fetched and decoded them after an offline reload and user interaction.
- Browser instrumentation observed the real decoder and buffer source calls. One ranked scenario played nine countdown cues, three starts, two transitions, nine rapid hits, one miss, one streak and one victory. Unit checks covered ties, losses, skipped digits and pause/resume.
- The suites checked independent persisted levels, legacy mute, cancellation on quit and reset, silent admin and spectator views, unavailable Web Audio and a corrupt recording.
- The decoded menu track's first-to-last sample difference stayed below 0.005 on both channels. Measured WAV peaks multiplied by eight voices at maximum effects gain stayed below digital full scale. These checks cover signal levels. Physical Mac speaker quality, audible loop continuity, rapid-hit clarity and end-to-end device latency remain unverified.

Vite retained its warnings about ignored Lucide client directives and the JavaScript chunk over 500 kB. No playback latency benchmark was performed.

[JetBrains workflow](jetbrains-workflow.md) · [Previous 2.1 report](testing-report-2.1.md)

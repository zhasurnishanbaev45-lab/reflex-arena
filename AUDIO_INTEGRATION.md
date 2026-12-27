# Reflex Arena — original audio kit

This pack includes original AI-generated game audio, created for Reflex Arena using OpenAI Sound. The recordings were trimmed and level-adjusted for game playback; the 24-second instrumental menu bed was encoded as MP3 and faded at its endpoints. No external songs, samples or services were requested.

Copy the included `public/audio` directory into the existing Reflex Arena 2.1 project root. Do not replace any other part of the project.

## Integration request for Codex in JetBrains Air

Upgrade audio only. Keep the current game mechanics, v2 competitive rules, data, backups, settings, and existing tests. Use the supplied local recordings, not synthesized substitutes. Inspect their actual filenames before implementing.

- Replace the oscillator hit and miss sounds in `src/game/arena.ts` with predecoded audio assets via Web Audio. Preserve low-latency input and support overlapping short effects without clipping.
- Use the countdown recording once per visible countdown digit, start when active play starts, round at each transition, streak only at a milestone (e.g. 5), and victory only on actual Ghost Rival win or new record. Trigger sounds on state changes, never each render/frame.
- Use menu.mp3 only in menus/title, quiet by default, and fade or stop before ranked/practice gameplay. Start music only after user interaction to honor browser autoplay restrictions; never start spectator/admin music.
- Use one shared sound manager and master gain, preserve the existing Volume and Mute values; make music separately optional. Mute stops all sound, disable sound on spectator view, and stop ongoing effects on quit/reset. Handle audio decoding failures gracefully without blocking gameplay.
- Ensure all audio files are copied into dist and included in the existing service worker asset precache. No external audio requests.
- Preserve the current rules version (v2; audio is presentation only). The game must remain fully playable even if audio cannot initialize.
- Add tests for cue selection/deduplication, mute, reset, and offline audio asset fetch/decode. Run lint, unit tests, build, and browser tests. Manually verify the sound on actual Mac hardware, including the loop seam and rapid hits. Document genuine use of JetBrains Air and any remaining limitations.

## 3.4 recording map

The existing eight supplied files remain unchanged. Community menu selection requests countdown.wav when unlocked. A short turn starts with countdown.wav or start.wav in Overdrive. round.wav marks subsequent stages. Correct inputs use hit.wav, every fifth completed combo uses streak.wav and mistakes use miss.wav. A confirmed nonfinal strike uses streak.wav, round.wav on a breach or start.wav on entering Overdrive. A directly committed finisher uses victory.wav. Operator approvals and TV stay silent. A buffer still loading may miss its cue. No cue delays the timer.

Master volume defaults to 100%, followed by the existing music and effects settings. Hidden documents mute, effects stop on combat cleanup and the mixer retains the eight-voice limit. Multiple visible menu windows can still play their own music. Keep a single player window at the booth.

Optional future owner-supplied, rights-cleared assets would be core-intro.wav, shield-impact.wav, shield-fracture.wav, breach.wav, overdrive.wav, core-collapse.wav and contribution-confirmed.wav. These are proposed recording names only. The application has no dependency on them.

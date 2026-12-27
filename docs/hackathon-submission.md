> Historical submission draft. For 3.3 use the [release overview](../README.md) and [demonstration](../AI_SHOWCASE.md).

# Reflex Arena 3.1 · Competitive Event Edition

Draft for Cloud9 x JetBrains — Sky's The Limit Hackathon, Event Mini Game.

**One laptop runs a complete offline tournament where every visitor can race the ghost of a player who has already walked away.**

[Repository](https://github.com/zhasurnishanbaev45-lab/reflex-arena) · [Screens and automated results](testing-report-3.1.md) · [Workflow record](jetbrains-workflow.md)

The 3.1 candidate is on a local branch. Add a public build URL, a video and the final public source revision only after approval. Volunteer feedback is pending.

## Inspiration

At a university fair, visitors arrive one at a time. The previous leader may be across campus by the time a challenger arrives. A list of final scores cannot show the moment someone catches up. Recording one score per second lets the crowd follow that chase without a network connection or a second gaming station.

## What it does

Visitors try a quick example or start immediately. They hit rings, repeat a sequence and select matching shapes under changing rules. Each round lasts 30 seconds. The broadcast shows the score gap. Players leave with a performance profile, a PNG and an optional challenge. The operator can run a qualifying table, freeze the cutoff, give finalists one shared new schedule and present the podium.

## How we built it

React and strict TypeScript control the event screens. Phaser draws a logical board. A deterministic engine advances from timestamps on both frames and inputs. IndexedDB transactions protect a single station reservation. BroadcastChannel carries transient snapshots. A generated service worker caches the production build, fonts and supplied recordings. Web Audio fades menu music and limits simultaneous effects. Canvas draws the result cards. A local QR encoder carries the ghost in a link, with file transfer available offline. Vite, Vitest and Playwright support development and testing.

Codex assisted with auditing, coding, testing and preparing documentation. See the workflow record for actual WebStorm evidence. The original project and supplied recordings remain credited in the README.

## Technical challenges and lessons

- A final needs a new seed and a frozen list of entrants. Replaying the same state transitions during a restore lets the operator reject impossible backups.
- A spectator can arrive halfway through a run. A snapshot request, periodic updates and expiry make a brief disconnect recoverable.
- A shared challenge can be edited. Its checksum detects accidental damage. The friend race remains unranked even when its seed matches a live competition.
- Updating an open booth risks mixing assets. Waiting for every old client to close gives the operator a predictable handover.

## Accomplishments and next steps

Automated tests exercise a full local bracket, offline recovery and real 2.2-to-3.1 data continuity. Next, rehearse on the actual display and speakers, test scanning at realistic distances and run the [volunteer protocol](user-testing.md). No visitor acceptance claims are made.

## Three-minute demo

Use an isolated rehearsal profile. Before recording, finish a qualifying run, register the next visitor before qualification starts and prepare both windows. Record real play. Label time cuts and any automated rehearsal footage. Ask permission before filming anyone.

| Time | Show | Narration |
| --- | --- | --- |
| 0:00–0:15 | A visitor approaches. Show the leader and the disconnected station. | “The leader has left the booth. Can the next visitor beat them? We can find out with one laptop and no venue Wi-Fi.” |
| 0:15–0:30 | Show the visitor registering during registration, then cut to their turn. Enter their alias and try the ring example. | “One public alias gets you into the bracket. The operator fixes the controls, number of attempts and cutoff.” |
| 0:30–1:00 | Start Signal Rush. Cut between the station and the live scores. | “Hit the rings. Avoid crosses. Cyan is today's challenger. Violet is the leader's actual score at the same second.” Call the visible gap. |
| 1:00–1:30 | Show a whole Pattern Recall sequence, then the player's response. | “Watch first, repeat second. A completed sequence moves the score. Look up at the crowd screen as the gap changes.” |
| 1:30–2:00 | Show Decision Storm, including a rule change. | “Find all three matching shapes. Read the rule again when it changes. Every expired match costs points.” |
| 2:00–2:20 | Show the real result, select a radar axis and download the card. | “Here's where this run gained points. Each axis explains its calculation. You can take the result home.” |
| 2:20–2:40 | After qualification closes, download a .race file and open it as another visitor. | “The next challenger gets this exact schedule and ghost. They can rematch without changing official standings.” |
| 2:40–3:00 | Cut to finalist status and the completed podium. Export the champion card. | “The final starts fresh. One run each. The winner gets this card and the organizer takes a backup. The booth stayed offline.” |

## Methodology and operation

Use the [published game formulas](scoring-methodology.md). Keep hardware fixed, supervise retries, compare only compatible runs and treat aliases as unverified. The profile describes in-game actions only.

Run npm ci, npm run build and npm run preview. Cache the player, /admin and /leaderboard windows on localhost in one profile. Test a disconnected reload, keep the player focused and export both heat and tournament backups. For approved hosting, serve dist at a dedicated HTTPS root with static directory indexes and revalidation for sw.js. See the [booth checklist](BOOTH-OPERATIONS.md).

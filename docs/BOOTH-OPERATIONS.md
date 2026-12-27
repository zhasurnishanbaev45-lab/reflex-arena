# 3.4 physical booth acceptance

Use disposable aliases and a separate rehearsal profile. Record device, browser, date, screen scaling, failures, staff initials and observed times. Do this before the first prize session.

- [ ] Plug in power. Extend the desktop to a real TV. Open the production build on localhost or HTTPS. Wait for Offline ready. Close old windows after updates. Disconnect venue networking, then reload the player, admin and leaderboard/?core routes.
- [ ] Set and test the Booth PIN. Lock the desk. Verify visitors cannot reach battle controls. Admin and both spectator views must remain silent. Unlock sound at the player, check all three sliders, mute, refresh and listen for clipping.
- [ ] Create a disposable battle with 1,500 HP and Review all. Start, pause and resume. Move the public window to the TV and use browser fullscreen. Check room-distance readability from the back of the line. Set OS sleep prevention if wake lock is unavailable. Confirm the display stays awake for an entire queue cycle.
- [ ] Test physical mouse, touch and keys 1–6, rotation, contrast, focus visibility and reduced motion. Ask a first-time visitor to describe the goal without coaching. Record confusion before explaining. Time entry, the complete challenge, score review and handoff separately.
- [ ] Keep one staffed player window. Confirm that a second Express or Standard launch is blocked. Look for the live gold preview, then check that only committed values reduce HP. Check [recovery](STATION-LOCK.md) before releasing a seat. Check zero HP change before approval. Approve once, reload the TV, verify identical HP, reject another result with reason, then reverse a valid result before victory. Leave a seat mid-run and rehearse reasoned release. Use Retry for a staged finish. Never release while another tab is still saving.
- [ ] Cross both thresholds and finish. Check totals, contributor count, final strike, PNG on the actual device, then resolve outstanding entries and archive. Export the private archive and restore in a fresh test profile. Compare event ID, rows, phases and HP. Keep original exports private.
- [ ] Rehearse a separate qualification and final with a DNF and a no-show. Resolve all eligible flags before starting finals or announcing winners. Use the same hardware throughout.
- [ ] Repeat at peak queue pace. Check browser storage, TV heat and sleep, audio, power, crash recovery and staff shift handover. Stop intake on a missing write, a mismatched screen or an unresolved prize decision.

## Operator quick reference

Choose Community Battle in admin. Pick attendance first, then override HP if needed. Hold flags only applies clean runs automatically. Review all requires staff approval after every run. Open boss display, lock the desk and direct visitors to Community Battle. Between turns export the event separately from Express, heats and tournaments. Reset requires confirmation and a reason and archives the unfinished battle. A completed battle stays visible until archived.

## Standard game checklist

## Before visitors arrive

1. Connect power and the second monitor. Extend the desktop. Use one browser profile and a dedicated origin. Avoid private browsing. Set the local clock and verify the event date.
2. Build and preview as described in the README. Load /, /admin and /leaderboard. Check the offline indicator. Disable networking, reload and complete a practice run. If the indicator never appears, reconnect and check site permissions and storage.
3. In /admin choose a unique event name. Leave the date blank for daily rotation or pin a date for a multi-day bracket. Choose Mouse, Touch or Mouse + keys. The last option requires the mouse for rings and keys 1–9 for the other rounds. Save configuration. Changing name, date or control scheme creates a separate board. Return to previous values to see previous scores.
4. Set countdown and idle timeout in seconds. Set Effects volume and Music volume independently. Mute silences both. Admin and spectator pages stay silent. On the player page, open Settings to unlock audio, listen across the 24-second loop boundary and try rapid taps in Practice. Confirm the level on the actual booth speakers. Supervised mode stores a salted PIN verifier locally. Keep device access supervised.
5. Open the spectator route in a second window on the extended monitor. Activate fullscreen there, then return focus to the player screen. Confirm the competition IDs match. Today filters the selected competition by local completion date.

## During play

Ask visitors to use a public alias without identifying details. Explain that a ranked attempt ends on focus loss, including switching to the operator window. Use Practice to demonstrate. Start New player for each visitor. Select Replay to retain a nickname or Next player to clear it. Idle menus return home. The spectator display stays active.

Use Quit on the player screen or Reset session in the admin tab to abandon play. The latter signals other local game tabs. Neither deletes scores. An interruption earns no score. Tournament interruptions consume attempts. If a storage warning appears, suspend ranked play and verify the latest entry before continuing.

## Backup and recovery

Export all JSON in /admin at breaks and at closing. The player leaderboard exports just its competition. Protect backups as they contain public aliases and timestamps. Restore a trusted JSON export in /admin from rules v1 or v2. Existing session IDs are skipped. Reapply the event settings separately and verify counts on the spectator display.

Remove invalid scores by selecting individual rows and confirming deletion. Clear all competition data affects open heats in this browser and requires confirmation. Make a verified backup first. Never clear site data to solve a cache problem without an export. Keep the local server or deployment available for recovery if the browser evicts its cache.

## Run independent open heats with Ghost Rival

Choose **Heat name** in /admin, for example Qualifier A. Select **Save configuration**. Check the champion and average for the active heat, then open **Spectator display** and choose **New player**. The leaderboard shows the event, heat, seed number, top ten, recent finishes and champion. A new high score triggers a short announcement.

The first recorded finish sets the pace. Subsequent ranked starts automatically challenge the highest-ranked compatible recording. The player is cyan and the ghost is violet. Its points update once per active second. Announce the points gap during play. The result compares the finish against the ghost and against an earlier run under the same alias. Offer **Save PNG** before selecting **Next player**.

To run another bracket, enter a different heat name and save. For a fresh schedule in the same heat, select **Rotate seed** and save. Loading an existing heat restores the recorded date, input method and seed number after saving. Check the date when switching back to daily rotation. Leave it blank to follow local dates. Switch between players to avoid interrupting a ranked session. The player menu also offers a Today filter for the chosen competition.

Upgrade between heats. Loading a v1 preset starts a v2 competition with those settings. Archived attempts remain in admin and Export all JSON. Only matching rule versions and schedules count toward the current board, personal best and ghost. Each nickname has one Top 10 place regardless of case. JSON backups preserve recordings and competition identifiers. Empty heat presets, operator preferences and PIN stay in this browser.

## Run Live Arena

1. Between sessions, open **Create tournament** in /admin. Enter a public event name, fixed input, qualification attempts and places (1–32 each, defaults 2 and 4). Confirm the draft settings. A draft leaves standalone heats available. Open registration to switch the station to tournament play.
2. Register each public alias once. Check spelling and the roster before starting qualification. Capitalization cannot create an extra entry. Keep a private operator checklist if you need to recognize returning visitors. The app does not authenticate them. Keep the unlocked admin window away from visitors.
3. Start qualification. Players enter their registered alias. The first completed run sets a ghost for the next compatible player. Announce attempts remaining. Focus loss, hiding the tab or quitting consumes a tournament attempt as DNF. If a crashed page leaves the station occupied, verify that play has ended, then confirm **Release station**. The invalidated run cannot submit.
4. Back up **Tournament JSON** between runs. Close qualification only after checking the cutoff and confirming finalist availability. The step is irreversible. Fewer finishers mean fewer finalists. Verify the frozen table using the Qualification view.
5. Start the final. Each finalist plays once on a fresh shared seed. Watch Waiting, Playing and Played on the lineup. Complete after every finalist has a finish, unresolved DNF counting as a consumed final, or a non-playing status. Auto presents the champion and up to two runners-up. Choose Standings for the full table. Save the **Champion card**, **Results CSV** and **Tournament JSON** before archiving. If a final cannot finish, Stop event → End without winner archives the results without awarding a title.
6. For recovery, cache the app in a clean profile, open Event history → Restore tournament and confirm the expected name and stage. Check aliases, scores, remaining attempts and podium before reopening. Active events cannot replace one another. Duplicate IDs are rejected. Only use trusted backups. CSV is for reading, not restoration. Export open heats separately. Keep settings and PIN separately.

For updates, keep the network available while the new cache installs. Close every arena tab including admin and spectator between sessions, reopen and verify the version and Offline ready indicator. Do a real disconnected reload. Do not erase storage. Pause intake and export immediately if saving fails.

On localhost share the downloaded challenge file via a local transfer. On a reachable HTTPS installation test the QR on the actual receiving phone before promising scanning. A first visit on another device needs access to the app. A previously cached receiver can load a file offline. Shared aliases, scores and seeds are public and unverified. Keep private details out of event and heat names.

## 3.1 supervised operation

In Personal mode the operator screen is open. Before admitting visitors open /admin/, enter a unique 4–12 digit Booth PIN and confirm Enable supervised booth. Test Lock controls and unlock. Each admin tab locks separately after two minutes without pointer or keyboard activity. Close unattended tabs. The local safeguard cannot prevent developer-tools access. The owner can recover a forgotten PIN by closing other tabs, opening browser developer tools for this origin, removing only the localStorage key arena-operator and reloading. If a legacy PIN remains, edit only the pin field of the settings JSON to an empty string. Preserve all IndexedDB databases. Set a new PIN immediately. Never clear all site data.

Choose Allow registration through qualification when creating a walk-up event. Otherwise registration ends at qualification start. Add late players in admin between attempts. The same seed, cutoff and limits apply. Open Participants and decisions, choose the action, enter a reason and confirm. Rename corrects the current public spelling. Hide substitutes a numbered alias. Historical actions remain in private JSON. Downloaded cards and files cannot be recalled. Removed aliases stay reserved for the audit trail. Remove only unplayed entrants. Withdraw or disqualify others.

Before starting finals, withdrawal automatically advances the next eligible qualifier by rank. Check the lineup before confirming. After start, use No-show, Withdrawn or Disqualified without replacements. Disqualification excludes an existing final score from placements but retains it in history. Zero eligible finishers produces No winner.

### Interrupted attempts and recovery

- Leaving the guide costs nothing. Accepting a tournament start consumes one allowance before countdown. Quit and focus loss record DNF. On a crash or reload, reopen the player page first to retry any staged result. Verify the last stored row and station status. If no result exists and the old player tab is closed, Release station records the DNF. Never release a live match.
- For an approved hardware incident select Restore attempt beside the matching DNF in its original stage. Record a short non-identifying reason and confirm. The attempt ID and timestamp stay in the audit history. Check remaining attempts before restarting.
- If a result is unsaved keep the window open. Try Retry save. If needed save Emergency export privately. With the original reservation still open, the unlocked operator can select Review emergency result, verify the station, alias, points and ID against the observed finish and confirm once. Reject untrusted files. Structural validation cannot prove authenticity. Without durable storage, closing the window can lose a finish.
- Keep backups separate from shareable challenges. Operator JSON includes schedules, original aliases and audit history. A client-side deterministic schedule can still be observed or memorized. Supervise the station and discourage filming.

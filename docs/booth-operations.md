# Booth checklist

## Before visitors arrive

1. Connect power and the second monitor. Extend the desktop. Use one browser profile and a dedicated origin. Avoid private browsing. Set the local clock and verify the event date.
2. Build and preview as described in the README. Load /, /admin and /leaderboard. Check the offline indicator. Disable networking, reload and complete a practice run. If the indicator never appears, reconnect and check site permissions and storage.
3. In /admin choose a unique event name. Leave the date blank for daily rotation or pin a date for a multi-day bracket. Choose Mouse, Touch or Mouse + keys. The last option requires the mouse for rings and keys 1–9 for the other rounds. Save configuration. Changing name, date or control scheme creates a separate board. Return to previous values to see previous scores.
4. Set countdown and idle timeout in seconds. Set Effects volume and Music volume independently. Mute silences both. Admin and spectator pages stay silent. On the player page, open Settings to unlock audio, listen across the 24-second loop boundary and try rapid taps in Practice. Confirm the level on the actual booth speakers. The optional PIN is stored in local preferences and only discourages accidental edits. Keep device access supervised.
5. Open the spectator route in a second window on the extended monitor. Activate fullscreen there, then return focus to the player screen. Confirm the competition IDs match. Today filters the selected competition by local completion date.

## During play

Ask visitors to use a public alias without identifying details. Explain that a ranked attempt ends on focus loss, including switching to the operator window. Use Practice to demonstrate. Start New player for each visitor. Select Replay to retain a nickname or Next player to clear it. Idle menus return home. The spectator display stays active.

Use Quit on the player screen or Reset session in the admin tab to abandon play. The latter signals other local game tabs. Neither deletes scores. An interrupted ranked attempt has no entry. If a storage warning appears, suspend ranked play and verify the latest entry before continuing.

## Backup and recovery

Export all JSON in /admin at breaks and at closing. The player leaderboard exports just its competition. Protect backups as they contain public aliases and timestamps. Restore a trusted JSON export in /admin from rules v1 or v2. Existing session IDs are skipped. Reapply the event settings separately and verify counts on the spectator display.

Remove invalid scores by selecting individual rows and confirming deletion. Clear all competition data affects every competition in this browser and requires confirmation. Make a verified backup first. Never clear site data to solve a cache problem without an export. Keep the local server or deployment available for recovery if the browser evicts its cache.

## Run a tournament with Ghost Rival

Choose **Heat name** in /admin, for example Qualifier A. Select **Save configuration**. Check the champion and average for the active heat, then open **Spectator display** and choose **New player**. The leaderboard shows the event, heat, seed number, top ten, recent finishes and champion. A new high score triggers a short announcement.

The first recorded finish sets the pace. Subsequent ranked starts automatically challenge the highest-ranked compatible recording. The player is cyan and the ghost is violet. Its points update once per active second. Announce the points gap during play. The result compares the finish against the ghost and against an earlier run under the same alias. Offer **Save PNG** before selecting **Next player**.

To run another bracket, enter a different heat name and save. For a fresh schedule in the same heat, select **Rotate seed** and save. Loading an existing heat restores the recorded date, input method and seed number after saving. Check the date when switching back to daily rotation. Leave it blank to follow local dates. Switch between players to avoid interrupting a ranked session. The player menu also offers a Today filter for the chosen competition.

Upgrade between heats. Loading a v1 preset starts a v2 competition with those settings. Archived attempts remain in admin and Export all JSON. Only v2 attempts count toward the current board, personal best and ghost. Each nickname has one Top 10 place regardless of case. JSON backups preserve recordings and competition identifiers. Empty heat presets, operator preferences and PIN stay in this browser.

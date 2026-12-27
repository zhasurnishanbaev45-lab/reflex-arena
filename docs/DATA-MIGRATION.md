# Upgrade and recovery

1. Finish or resolve an active seat. Export open scores and each tournament separately. Retain original JSON and the previous build. Keep the same protocol, hostname, port and browser profile.
2. Serve the new production build. Close all old clients and reopen online or on the local server. Wait for Offline ready, then rehearse a refresh offline. Each build uses a new cache ID under the existing base-specific prefix. A subpath scopes the worker but shares browser storage with its origin.
3. Confirm the current tournament stage, attempts, controls, scoring rules and leaderboard. Never clear site data as an upgrade step. Test restores in an empty profile first.

## Compatibility

- No destructive rewrite of ranked records. V1 remains archival. V2 records retain their points. A missing timeline never creates a synthetic ghost. Legacy heat settings with controls default to V2. Select **Heat scoring** in admin to change rules and save. V3 creates a separate table. Loading prior settings restores their rule family.
- New tournaments default to V3. Existing schema 2 tournaments without scoringVersion retain V2 for qualification and finals. Schema 1 migration reconstructs the event transactionally. A failed migration aborts the transaction. The event schema is independent of the game rules. New results include explicit scoringVersion and controls. Reject contradictory metadata. Older applications cannot be assumed to read V3 backups.
- RA1 challenge headers retain their original rule slot. Decoding exposes scoringVersion and selects the sender's rules. Cross-input rematches stay unranked.
- Adaptive practice uses the separate local key reflex-training-1 with up to 100 recent summaries across aliases. Invalid entries are ignored, repeated IDs replace prior entries and write failures show a warning. Anonymous study sessions do not add named summaries. Training summaries are local convenience data outside competitive JSON exports. Ordinary practice and friend sessions remain outside standings.

Recover by preserving the original profile and importing known-good backups in a separate profile on a compatible build. A duplicate tournament ID cannot replace an existing event. Preserve backup field ordering and use the original export files. A direct downgrade on a live profile containing newer data is untested.

## 3.3 Community Showdown

The existing reflex-arena and reflex-live databases retain their versions. The new reflex-community-1 database uses version 1 and an events store keyed by ID. Each record contains a schema-1 snapshot plus journal. The reserved ID express separates short standalone results. Tournament review decisions extend the schema-2 action vocabulary. Retain pre-upgrade backups as old clients cannot interpret the new actions. Do not mix client versions on a station.

All short-mode writes run in one serialized read/write transaction. Check the current reservation and replay the trace, then replace the event with one record containing the score, audit entry, credited amount, crossings and victory. Reads replay changed snapshots and compare the complete serialized projection. Unexpected data prevents further community edits. Keep the damaged profile intact. Restore a trusted export into a clean profile and verify the result. Ordered JSON comparison detects inconsistencies but provides no authenticity guarantee. Avoid editing field order. The restore dialog limits files to 30 MB.

Before a finish, localStorage stages the trace under a key ending in the seat ID. On commit remove the staging entry. If the window closes between those steps the database wins. A staged record with a live reservation can be retried from the player or desk. A failed write keeps a memory copy and offers Export evidence. Staff can choose Recover evidence on the matching seat, provide a reason and review the held row. If both storage systems fail, keep the tab open and export immediately. A reload in this condition can lose that unfinished result. Mid-game reloads retain the reservation, without a playable resume. Release with a reason for a fresh attempt. Short games do not consume tournament attempts.

Export each community event and Express separately, preferably between turns. The archives section accepts either. Restore refuses duplicate IDs, a second active battle, simultaneous short reservations, altered HP or results inconsistent with the journal. Restore Express before playing it on a new profile. A backup taken during a turn can include a reserved seat and excludes unsaved play. Separate exports are required for open heats and tournaments.

## 3.4 · no destructive migration

Back up each domain, finish or recover outstanding seats and close all old clients before restarting. Keep the same protocol, host, port and browser profile. IndexedDB schemas and rule IDs are unchanged. The preferences reader accepts a boolean shake and integer master volume 0–100, with defaults off and 100 for old profiles. The new lock is ephemeral. See [station recovery](STATION-LOCK.md) for interrupted starts and the new staged Standard heat. An emergency Standard export is a one-row heat JSON array for Restore backup. Cup evidence retains its dedicated review format. Preview messages are never imported or stored.

# Personal tweaks

A userscript for Frank's own use. Tampermonkey updates it from the raw
file on `main`, so every push goes live: bump `@version` with every change
and ask Frank before each push.

## Rules for this repo

- The repo is public. Frank, 2026-12-04: keep all notes, findings and
  history in his private project folder, not here, and don't name the
  product or the site in anything in this repo (code, comments, tests,
  docs, commit messages). The script finds what it needs at run time.
- Never commit vendor code, captured network logs, probe output or the
  test bench.
- Before working here, read the private project folder's CLAUDE.md and
  its `notes/coding-notes.md` (Claude's memory says where the folder is;
  if it doesn't, ask Frank).

## For catch-up and wrap-up

- Tests: `sh tests/run-all.sh` (Node and Playwright with Chromium; run
  with the Bash sandbox disabled).
- Status, standing rules, findings and reminders: the private project
  folder (`log.md`, `CLAUDE.md`, `notes/`).

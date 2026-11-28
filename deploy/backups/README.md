# Private Drive backups (VPS only)

`backup.py` transports **existing** database archives and exact default-branch GitHub source to two dedicated private Drive folders. It never generates a database dump, changes the live website or builds Android.

## Cadence and retention

- Database: 03:15 UTC daily (08:45 IST), after the existing owner's 02:30 UTC archive producer. A missed timer runs after the server resumes. Today must exist and gzip integrity must pass; otherwise the job fails without deleting old Drive backups. Bootstrap includes the latest five existing daily archives. Retain five newest successful snapshot dates; older managed backups move to Drive trash only after successful verification. This is five successful daily snapshots, not guaranteed coverage if the producer fails.
- Code: check the GitHub default branch every 15 minutes. Upload only if its commit changed. Include `src/`, `mobile/`, deployment scripts, assets and docs; exclude environment secrets, signing keys, dependencies, repository metadata and generated build output. Keep the latest verified source ZIP, replacing the prior one only after checksum verification. A code edit not committed to the synced GitHub branch is not captured. Same-day changes replace the code backup; unchanged days do not upload.
- Scope: dedicated objects tagged `service=tanyora-backups`, their kind, and `verified=true`, inside the configured folders only. Existing storage videos and unrelated Drive files are never pruned. The owner's local archive retention/producer is not changed. Drive trash still consumes space until it is emptied or expires.

## Installation/configuration

Copy this directory to `/opt/tanyora-backup`, and the service/timers into `/etc/systemd/system`. Use the VPS Python `requests` package. Store configuration in **root-only** `/etc/tanyora-backup.env` (0600), never GitHub:

- `LOVABLE_API_KEY`, `GOOGLE_DRIVE_API_KEY`, `GITHUB_API_KEY`: linked gateway credentials supplied securely by the operator.
- `BACKUP_DB_FOLDER`, `BACKUP_CODE_FOLDER`: dedicated Drive folder IDs.
- `BACKUP_GITHUB_REPO`: exact owner/repository.
- `BACKUP_DB_DIR`: existing archive directory, defaults to `/root/backups`.

Run the two oneshot services, confirm successful provider checksums and inspect the Drive folders, then enable the two timers. Check failures with `journalctl -u tanyora-backup@database -u tanyora-backup@code`; use `systemctl list-timers 'tanyora-backup-*'` to see upcoming runs. No managed Cloud HTTP schedule or app endpoint is involved. These gateway-backed jobs require the Lovable connector/key to remain valid even after changing development editors; revocation must be repaired before scheduled jobs can resume.

## Recovery boundaries

The database transport verifies compressed-file integrity and Drive size/MD5, **not a test restore**. Existing archives cover only the schemas produced by the owner's existing producer; do not claim this is a full database/project backup. Database archives can contain sensitive account data, so never share these folders publicly. Test recoverability on an isolated backend, never production. Storage videos, R2/Drive originals, server secrets, provider settings, Expo credentials and signing keys are **not** included in source or database archives; keep them privately with the operator. Uncommitted live VPS edits are not part of a GitHub source backup.

Tests: `python3 -m unittest discover -s deploy/backups -p 'test_*.py'`.
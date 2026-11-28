# Backup transport
- Run backup automation only as a VPS Python service, outside website and native runtime, so backups cannot affect playback or app builds.
- Consume already-produced database archives; never generate a database dump here. Preserve the owner's existing archive producer.
- Keep credentials in a root-only environment file; use linked connector gateways for both GitHub and Drive.
- Verify uploaded size and MD5 before retaining a backup or trashing older managed objects; scope cleanup to dedicated folders and service appProperties.
- Pull the exact default-branch commit from GitHub; strip secrets, repository metadata, dependencies and generated output from code archives.
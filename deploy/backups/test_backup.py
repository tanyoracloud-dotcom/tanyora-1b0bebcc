import datetime as dt
import gzip
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from backup import (DB_KEEP_DAYS, backup_code, backup_database,
                    obsolete_database, recent_database_archives, safe_source)


class BackupTests(unittest.TestCase):
    def test_keep_five_daily_database_backups(self):
        self.assertEqual(DB_KEEP_DAYS, 5)
        items = [{'id': str(n), 'appProperties': {'day': '2026-11-%02d' % n}}
                 for n in range(20, 29)]
        self.assertEqual([x['id'] for x in obsolete_database(items)], ['20', '21', '22', '23'])

    def test_database_keeps_one_snapshot_per_day(self):
        items = [{'id': 'old', 'createdTime': '2026-11-28T03:00:00Z',
                  'appProperties': {'day': '2026-11-28'}},
                 {'id': 'new', 'createdTime': '2026-11-28T04:00:00Z',
                  'appProperties': {'day': '2026-11-28'}}]
        self.assertEqual([x['id'] for x in obsolete_database(items)], ['old'])

    def test_existing_archives_select_latest_five(self):
        with tempfile.TemporaryDirectory() as tmp:
            for n in range(20, 30):
                Path(tmp, 'db-2026-11-%02d.sql.gz' % n).touch()
            result = recent_database_archives(tmp, dt.date(2026, 11, 28))
            self.assertEqual([day.day for day, _ in result], [28, 27, 26, 25, 24])

    def test_source_excludes_private_files_and_generated_output(self):
        for name in ['.env', 'service.env', 'mobile/.env.production', 'mobile/android/upload.keystore',
                     '.git/config', 'mobile/node_modules/x.js', '.output/server/index.mjs', '../private']:
            self.assertFalse(safe_source(name), name)
        for name in ['mobile/app.json', 'src/routes/index.tsx', 'deploy/env.production.example']:
            self.assertTrue(safe_source(name), name)

    def test_failed_upload_never_deletes_old_database_backups(self):
        from unittest.mock import Mock
        drive = Mock()
        drive.items.return_value = []
        drive.upload.side_effect = RuntimeError('network failure')
        with tempfile.TemporaryDirectory() as tmp:
            with gzip.open(Path(tmp, 'db-2026-11-28.sql.gz'), 'wb') as stream:
                stream.write(b'test archive')
            with self.assertRaises(RuntimeError):
                backup_database(drive, 'folder', tmp, dt.date(2026, 11, 28))
        drive.trash.assert_not_called()

    def test_unchanged_code_is_not_uploaded_again(self):
        from unittest.mock import Mock
        drive, github = Mock(), Mock()
        revision = 'a' * 40
        drive.items.return_value = [{'appProperties': {'revision': revision}}]
        github.request.return_value.json.side_effect = [{'default_branch': 'main'}, {'sha': revision}]
        with patch('backup.Gateway', return_value=github):
            backup_code(drive, 'folder', 'owner/repo', dt.date(2026, 11, 28))
        drive.upload.assert_not_called()
        drive.trash.assert_not_called()

    def test_missing_today_database_keeps_old_backups(self):
        from unittest.mock import Mock
        drive = Mock()
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):
                backup_database(drive, 'folder', tmp, dt.date(2026, 11, 28))
        drive.trash.assert_not_called()


if __name__ == '__main__':
    unittest.main()
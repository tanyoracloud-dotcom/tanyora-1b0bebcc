import unittest
from unittest.mock import patch
import io
import os
import tempfile
import drive_service as service


class PrivateDelivery(unittest.TestCase):
    def test_signed_link_bound_to_exact_path_and_expiry(self):
        with patch.dict(service.os.environ, {'JWT_SECRET': 'isolated-fixture-only'}), patch.object(service.time, 'time', return_value=1000):
            token = service.sign('owner/file.mp4', 3600)
            self.assertTrue(service.valid_signature(token, 'owner/file.mp4'))
            self.assertFalse(service.valid_signature(token, 'owner/another.mp4'))
        with patch.dict(service.os.environ, {'JWT_SECRET': 'isolated-fixture-only'}), patch.object(service.time, 'time', return_value=4601):
            self.assertFalse(service.valid_signature(token, 'owner/file.mp4'))

    def test_upload_accepts_5_and_10_gib_but_not_larger(self):
        self.assertEqual(service.MAX_UPLOAD, 10 * 1024**3)
        self.assertIsNone(service.restriction('owner/video.mp4', 5 * 1024**3, service.MAX_UPLOAD))
        self.assertIsNone(service.restriction('owner/video.mp4', 10 * 1024**3, service.MAX_UPLOAD))
        self.assertIsNotNone(service.restriction('owner/video.mp4', 10 * 1024**3 + 1, service.MAX_UPLOAD))

    def test_interrupted_body_rejected(self):
        reader = service.LimitedReader(io.BytesIO(b'abc'), 4)
        self.assertEqual(reader.read(), b'abc')
        with self.assertRaises(ValueError):
            reader.read()

    def test_signed_url_avoids_double_encoding_and_recovers_legacy_encoded_paths(self):
        path = 'fc9526f0-9848-4b5e-bec0-f0f9fd23cc5b/terabox-id-L0vers in Bathroom@2.mp4'
        with patch.dict(service.os.environ, {'JWT_SECRET': 'isolated-fixture-only'}), patch.object(service.time, 'time', return_value=1000):
            signed = service.signed_url_path(path, 3600)
            self.assertIn('L0vers in Bathroom@2.mp4?token=', signed)
            self.assertNotIn('%20', signed)
            self.assertNotIn('%40', signed)
            token = signed.split('?token=', 1)[1]
            encoded_once = 'fc9526f0-9848-4b5e-bec0-f0f9fd23cc5b/terabox-id-L0vers%20in%20Bathroom%402.mp4'
            fake_row = ('drive_1', 100, 'video/mp4', 'fc9526f0-9848-4b5e-bec0-f0f9fd23cc5b', None)
            with patch.object(service, 'lookup', side_effect=lambda p: fake_row if p == path else None):
                resolved, row = service.resolve_path(encoded_once, token)
                self.assertEqual(resolved, path)
                self.assertEqual(row, fake_row)
                bad_resolved, bad_row = service.resolve_path(encoded_once, 'invalid.token.sig')
                self.assertIsNone(bad_row)

    def test_parse_byte_range_supports_open_closed_suffix_and_rejects_invalid(self):
        self.assertEqual(service.parse_byte_range('bytes=0-65535', 100000), (0, 65535))
        self.assertEqual(service.parse_byte_range('bytes=0-', 100000), (0, 99999))
        self.assertEqual(service.parse_byte_range('bytes=-512', 100000), (99488, 99999))
        self.assertEqual(service.parse_byte_range('bytes=100000-', 100000), (-1, -1))
        with self.assertRaises(ValueError):
            service.parse_byte_range('bytes=0-1,2-3', 100000)

    def test_media_cache_store_and_evict(self):
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(service, 'MEDIA_CACHE_DIR', tmp), patch.object(service, 'MEDIA_CACHE_MIN_FREE', 0):
                data = b'0123456789' * 10
                service.store_cache_from_file('owner/clip.mp4', io.BytesIO(data), len(data))
                cached = service.cache_path('owner/clip.mp4')
                self.assertTrue(os.path.isfile(cached))
                with open(cached, 'rb') as fh:
                    self.assertEqual(fh.read(), data)
                service.evict_cache('owner/clip.mp4')
                self.assertFalse(os.path.exists(cached))


if __name__ == '__main__':
    unittest.main()
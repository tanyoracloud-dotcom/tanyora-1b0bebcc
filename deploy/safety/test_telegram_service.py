import unittest
from unittest.mock import MagicMock, patch
import telegram_service as telegram

class TelegramRules(unittest.TestCase):
    def test_private_identity(self):
        self.assertIsNotNone(telegram.private_message({'message': {'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123}}}))
        self.assertIsNone(telegram.private_message({'message': {'chat': {'id': -123, 'type': 'group'}, 'from': {'id': 123}}}))
        self.assertIsNone(telegram.private_message({'message': {'chat': {'id': 456, 'type': 'private'}, 'from': {'id': 123}}}))

    def test_only_owner_hosts(self):
        self.assertEqual(telegram.source_slug('https://tanyora.com/s/abc123'), 'abc123')
        self.assertIsNone(telegram.source_slug('https://evil.test/s/abc123'))
        self.assertIsNone(telegram.source_slug('https://tanyora.com@evil.test/s/abc123'))
        self.assertIsNone(telegram.source_slug('http://tanyora.com/s/abc123'))

    def test_unconnected_cannot_upload(self):
        cur = MagicMock(); cur.fetchone.return_value = None
        conn = MagicMock(); conn.cursor.return_value.__enter__.return_value = cur
        with patch.object(telegram, 'db') as db, patch.object(telegram, 'upload') as upload:
            db.return_value.__enter__.return_value = conn
            result, done = telegram.process('upload', 1, {'message': {'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123}, 'video': {'file_id': 'test'}}}, None)
            self.assertIn('ACCOUNT NOT CONNECTED', result); self.assertTrue(done); upload.assert_not_called()

    def test_oversized_is_not_downloaded(self):
        with patch.object(telegram, 'api') as api:
            fid, result = telegram.upload('upload', 1, 'owner', {'file_size': 20 * 1024 * 1024 + 1})
            self.assertIsNone(fid); self.assertIn('20 MB', result); api.assert_not_called()

    def test_bad_pairing_never_queries(self):
        cur = MagicMock()
        self.assertFalse(telegram.pair(cur, 123, 'bad'))
        cur.execute.assert_not_called()

    def test_stable_fifteen_letter_key_is_reusable(self):
        for _ in range(2):
            cur = MagicMock(); cur.fetchone.side_effect = [('owner',), (123,)]
            self.assertTrue(telegram.pair(cur, 123, 'AbCdEfGhIjKlMnO'))
            self.assertIn('telegram_api_keys', cur.execute.call_args_list[0].args[0])
            self.assertFalse(any('DELETE FROM public.telegram_pairing' in c.args[0] for c in cur.execute.call_args_list))

    def test_stable_key_cannot_take_another_identity(self):
        cur = MagicMock(); cur.fetchone.side_effect = [('owner',), (999,)]
        self.assertFalse(telegram.pair(cur, 123, 'AbCdEfGhIjKlMnO'))
        self.assertFalse(any('DELETE' in c.args[0] for c in cur.execute.call_args_list))

    def test_short_key_is_rejected(self):
        cur = MagicMock()
        self.assertFalse(telegram.pair(cur,123,'AbCdEfGhI'))
        cur.execute.assert_not_called()

    def test_progress_card_shows_percent_and_eta(self):
        card = telegram.progress_card('cloud', 5 * 1024**2, 10 * 1024**2, telegram.time.monotonic() - 5)
        self.assertIn('50%', card); self.assertIn('Time left', card)

    def test_link_keyboard_offers_copy_and_share(self):
        rows = telegram.link_keyboard('x https://tanyora.com/s/abc123 y')['inline_keyboard']
        self.assertEqual(rows[0][1]['copy_text']['text'], 'https://tanyora.com/s/abc123')
        self.assertIn('t.me/share', rows[1][0]['url'])

    def test_terabox_url_validation(self):
        self.assertEqual(telegram.terabox_url('Watch https://terasharefile.com/s/1mpVDP5D7o3aOHDy54GR0Bw now'), 'https://terasharefile.com/s/1mpVDP5D7o3aOHDy54GR0Bw')
        self.assertEqual(telegram.terabox_url('https://1024terabox.com/s/1jV4tzRw'), 'https://1024terabox.com/s/1jV4tzRw')
        self.assertIsNone(telegram.terabox_url('http://1024terabox.com/s/1jV4tzRw'))
        self.assertIsNone(telegram.terabox_url('https://evil.test/s/1jV4tzRw'))
        self.assertIsNone(telegram.terabox_url('https://1024terabox.com@evil.test/s/1jV4tzRw'))

    def test_unconnected_cannot_convert_terabox(self):
        cur = MagicMock(); cur.fetchone.return_value = None
        conn = MagicMock(); conn.cursor.return_value.__enter__.return_value = cur
        with patch.object(telegram, 'db') as db, patch.object(telegram, 'import_terabox') as importer:
            db.return_value.__enter__.return_value = conn
            result, done = telegram.process('terabox', 1, {'message': {'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123}, 'text': 'https://terasharefile.com/s/1abc'}}, None)
            self.assertIn('ACCOUNT NOT CONNECTED', result); self.assertTrue(done); importer.assert_not_called()

    def test_terabox_oversized_rejected_before_download(self):
        fake_resp = MagicMock(ok=True)
        fake_resp.json.return_value = {'status': 'success', 'list': [{'name': 'big.mp4', 'size': 100 * 1024 * 1024 + 1, 'type': 'video', 'is_dir': '0', 'normal_dlink': 'https://cdn.example/video.mp4'}]}
        fake_session = MagicMock()
        fake_session.post.return_value = fake_resp
        with patch.dict(telegram.os.environ, {'XAPIVERSE_TERABOX_KEY': 'test-key'}), patch.object(telegram, 'http_session', return_value=fake_session):
            meta, err = telegram.resolve_terabox('https://terasharefile.com/s/1abc')
            self.assertIsNone(meta); self.assertIn('100 MB', err)

    def test_terabox_ready_returns_tanyora_link(self):
        cur = MagicMock()
        cur.fetchone.side_effect = [('owner-1',), ('slug123', 'clean', True, 'clip.mp4', 15 * 1024 * 1024)]
        conn = MagicMock(); conn.cursor.return_value.__enter__.return_value = cur
        with patch.object(telegram, 'db') as db, patch.object(telegram, 'import_terabox', return_value=('fid-1', None)):
            db.return_value.__enter__.return_value = conn
            result, done = telegram.process('terabox', 2, {'message': {'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123}, 'text': 'https://terasharefile.com/s/1abc'}}, None)
            self.assertTrue(done); self.assertIn('https://tanyora.com/s/slug123', result); self.assertIn('clip.mp4', result)

    def test_terabox_start_shows_usage_instructions(self):
        cur = MagicMock()
        conn = MagicMock(); conn.cursor.return_value.__enter__.return_value = cur
        with patch.object(telegram, 'db') as db:
            db.return_value.__enter__.return_value = conn
            result, done = telegram.process('terabox', 3, {'message': {'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123}, 'text': '/start'}}, None)
            self.assertTrue(done); self.assertIn('TERABOX CONVERTER', result); self.assertIn('How to use', result); self.assertIn('1024terabox.com', result)

    def test_oc_detects_link_in_text_photo_caption_and_entities(self):
        self.assertEqual(telegram.source_slug('Watch now: https://tanyora.com/s/clip_99!'), 'clip_99')
        msg = {
            'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123},
            'photo': [{'file_id': 'p1'}],
            'caption': 'Full clip here https://tanyora.com/s/photo77',
        }
        cur = MagicMock(); cur.fetchone.return_value = ('owner-1',)
        conn = MagicMock(); conn.cursor.return_value.__enter__.return_value = cur
        with patch.object(telegram, 'db') as db, patch.object(telegram, 'convert', return_value='https://tanyora.com/s/new77') as conv:
            db.return_value.__enter__.return_value = conn
            result, done = telegram.process('oc', 4, {'message': msg}, None)
            self.assertTrue(done); conv.assert_called_once_with(cur, 'owner-1', 'photo77'); self.assertIn('new77', result)

    def test_terabox_detects_link_in_photo_video_caption_and_hyperlink(self):
        photo_msg = {
            'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123},
            'photo': [{'file_id': 'p1'}],
            'caption': 'Check out this clip\nhttps://1024terabox.com/s/1photoLink',
        }
        cur = MagicMock()
        cur.fetchone.side_effect = [('owner-1',), ('slug_p', 'clean', True, 'vid.mp4', 5 * 1024 * 1024)]
        conn = MagicMock(); conn.cursor.return_value.__enter__.return_value = cur
        with patch.object(telegram, 'db') as db, patch.object(telegram, 'import_terabox', return_value=('fid-p', None)) as imp:
            db.return_value.__enter__.return_value = conn
            result, done = telegram.process('terabox', 5, {'message': photo_msg}, None)
            self.assertTrue(done); self.assertIn('https://tanyora.com/s/slug_p', result)
            self.assertEqual(imp.call_args.args[4], 'https://1024terabox.com/s/1photoLink')

        video_entity_msg = {
            'chat': {'id': 123, 'type': 'private'}, 'from': {'id': 123},
            'video': {'file_id': 'v1'},
            'caption': 'Tap Watch Now',
            'caption_entities': [{'type': 'text_link', 'offset': 4, 'length': 9, 'url': 'https://terasharefile.com/s/1hiddenLink'}],
        }
        cur2 = MagicMock()
        cur2.fetchone.side_effect = [('owner-1',), ('slug_v', 'clean', True, 'vid2.mp4', 8 * 1024 * 1024)]
        conn2 = MagicMock(); conn2.cursor.return_value.__enter__.return_value = cur2
        with patch.object(telegram, 'db') as db, patch.object(telegram, 'import_terabox', return_value=('fid-v', None)) as imp2:
            db.return_value.__enter__.return_value = conn2
            result2, done2 = telegram.process('terabox', 6, {'message': video_entity_msg}, None)
            self.assertTrue(done2); self.assertIn('https://tanyora.com/s/slug_v', result2)
            self.assertEqual(imp2.call_args.args[4], 'https://terasharefile.com/s/1hiddenLink')

if __name__ == '__main__':
    unittest.main()
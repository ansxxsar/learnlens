"""Tests for the deployment endpoints and settings helpers."""

import tempfile
from pathlib import Path

from django.test import SimpleTestCase, override_settings

from config.settings import _database_from_url


class HealthTests(SimpleTestCase):
    def test_answers_ok_without_sign_in(self):
        response = self.client.get('/health')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ok'})
        self.assertIn('no-cache', response['Cache-Control'])

    def test_rejects_writes(self):
        self.assertEqual(self.client.post('/health').status_code, 405)


class SpaIndexTests(SimpleTestCase):
    def setUp(self):
        self.dist = Path(tempfile.mkdtemp())
        (self.dist / 'index.html').write_text('<!doctype html><div id="root"></div>')

    def test_page_routes_return_the_frontend(self):
        with override_settings(FRONTEND_DIST_DIR=self.dist):
            for path in ('/', '/my-courses', '/course/3/gradebook', '/sign-in', '/coursework'):
                with self.subTest(path=path):
                    response = self.client.get(path)
                    self.assertEqual(response.status_code, 200)
                    self.assertIn(b'id="root"', b''.join(response.streaming_content))

    def test_api_prefixes_are_not_swallowed(self):
        with override_settings(FRONTEND_DIST_DIR=self.dist):
            # Unknown API URLs keep answering 404 instead of returning the page.
            self.assertEqual(self.client.get('/auth/unknown').status_code, 404)
            self.assertEqual(self.client.get('/courses/unknown/x').status_code, 404)
            self.assertEqual(self.client.get('/static/missing.css').status_code, 404)
            # /admin still redirects to the admin site.
            self.assertEqual(self.client.get('/admin').status_code, 301)

    def test_answers_404_when_the_frontend_is_not_built(self):
        with override_settings(FRONTEND_DIST_DIR=self.dist / 'missing'):
            self.assertEqual(self.client.get('/my-courses').status_code, 404)


class DatabaseUrlTests(SimpleTestCase):
    def test_parses_a_render_style_url(self):
        settings = _database_from_url('postgresql://user:p%40ss@db.internal:6543/learnlens')

        self.assertEqual(settings['NAME'], 'learnlens')
        self.assertEqual(settings['USER'], 'user')
        self.assertEqual(settings['PASSWORD'], 'p@ss')
        self.assertEqual(settings['HOST'], 'db.internal')
        self.assertEqual(settings['PORT'], '6543')

    def test_defaults_the_port(self):
        self.assertEqual(_database_from_url('postgres://u:p@host/db')['PORT'], '5432')

    def test_rejects_other_databases(self):
        with self.assertRaises(ValueError):
            _database_from_url('mysql://u:p@host/db')
